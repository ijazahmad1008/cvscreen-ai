import { jobsRepository } from '@/lib/repositories';
import { runScreeningForApplication } from './screeningPipeline';

// In-process FIFO queue backed by persistent storage/data/jobs.json.
let queue = Promise.resolve();
let pending = 0;

function isPermanentError(message = '') {
  return /Application not found|does not have an uploaded CV|Unsupported CV format|could not be found|position was not found/i.test(
    String(message)
  );
}

async function executeJobWithRetry(job, applicationId, options) {
  const maxAttempts = Number(job.maxAttempts || 2);
  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    await jobsRepository.update(job.id, {
      status: 'running',
      attempts: attempt,
      startedAt: job.startedAt || new Date().toISOString(),
    });
    try {
      const result = await runScreeningForApplication(applicationId, options);
      await jobsRepository.update(job.id, {
        status: 'completed',
        lastError: null,
        score: result.score,
        provider: result.provider,
        completedAt: new Date().toISOString(),
      });
      return result;
    } catch (error) {
      lastError = error;
      await jobsRepository.update(job.id, {
        lastError: String(error.message || 'Screening failed').slice(0, 300),
      });
      if (isPermanentError(error.message) || attempt >= maxAttempts) {
        await jobsRepository.update(job.id, {
          status: 'failed',
          failedAt: new Date().toISOString(),
        });
        throw error;
      }
    }
  }
  throw lastError;
}

let staleJobsRecovered = false;
async function recoverStaleJobs() {
  if (staleJobsRecovered) return;
  staleJobsRecovered = true;
  try {
    // Jobs left pending/running by a previous process can never finish; mark them failed so they are not stuck forever.
    const stale = await jobsRepository.findPending();
    for (const job of stale) {
      await jobsRepository.update(job.id, { status: 'failed', lastError: 'Interrupted by server restart.', failedAt: new Date().toISOString() });
    }
  } catch (error) {
    console.error('Could not recover stale screening jobs:', error.message);
  }
}

export async function enqueueScreening(applicationId, options = {}) {
  await recoverStaleJobs();
  const job = await jobsRepository.create({
    type: 'cv_screening',
    applicationId,
    requestedBy: options.requestedBy || 'system',
    status: 'pending',
    attempts: 0,
    maxAttempts: 2,
    lastError: null,
  });

  pending += 1;
  const task = queue.then(() => executeJobWithRetry(job, applicationId, options));
  queue = task
    .catch((error) => {
      console.error(`Screening queue task failed for ${applicationId}:`, error.message);
    })
    .finally(() => {
      pending = Math.max(0, pending - 1);
    });
  return task;
}

export function getScreeningQueueState() {
  return { pending, running: pending > 0 };
}
