import {
  applicationsRepository,
  positionsRepository,
  criteriaRepository,
  extractionsRepository,
  screeningsRepository,
} from '@/lib/repositories';
import { parseCvForApplication } from './cvParser';
import { createFallbackScreening } from '@/lib/ai/fallback';
import { enrichScreeningWithGemini } from '@/lib/ai/gemini';

export async function runScreeningForApplication(applicationId, { requestedBy = 'system' } = {}) {
  const application = await applicationsRepository.getById(applicationId);
  if (!application) throw new Error('Application not found.');
  if (!application.cvId) throw new Error('This application does not have an uploaded CV.');
  const position = await positionsRepository.getById(application.positionId);
  if (!position) throw new Error('The linked internship position was not found.');

  await applicationsRepository.update(application.id, {
    screeningStatus: 'processing',
    screeningError: null,
    screeningStartedAt: new Date().toISOString(),
  });
  try {
    const extraction = await parseCvForApplication(application);
    const savedExtraction = await extractionsRepository.upsert(extraction);
    const criteria = await criteriaRepository.getByPositionId(position.id);
    const fallback = createFallbackScreening({
      application,
      position,
      criteria,
      extraction: savedExtraction,
    });
    const screening = await enrichScreeningWithGemini({
      application,
      position,
      extraction: savedExtraction,
      fallback,
    });
    const savedScreening = await screeningsRepository.upsert({
      applicationId: application.id,
      positionId: position.id,
      ...screening,
      finalScore: screening.score,
      requestedBy,
      extractionId: savedExtraction.id,
    });
    await applicationsRepository.update(application.id, {
      screeningStatus: 'completed',
      screeningScore: savedScreening.score,
      screeningProvider: savedScreening.provider,
      screeningCompletedAt: savedScreening.screenedAt,
      flags: {
        ...(application.flags || {}),
        priority: savedScreening.score >= Number(criteria.autoFlagThreshold ?? 80),
        needsManualReview: Boolean(savedExtraction.needsManualReview),
      },
    });
    return {
      applicationId: application.id,
      score: savedScreening.score,
      provider: savedScreening.provider,
      needsManualReview: Boolean(savedExtraction.needsManualReview),
      screening: savedScreening,
    };
  } catch (error) {
    await applicationsRepository.update(application.id, {
      screeningStatus: 'failed',
      screeningError: String(error.message || 'Screening failed').slice(0, 300),
    });
    throw error;
  }
}

export async function rescorePositionApplications(positionId, { requestedBy = 'criteria-update' } = {}) {
  const position = await positionsRepository.getById(positionId);
  if (!position) throw new Error('Position not found.');
  const [criteria, allApps, allExtractions] = await Promise.all([
    criteriaRepository.getByPositionId(position.id),
    applicationsRepository.getAll(),
    extractionsRepository.getAll(),
  ]);

  const targetApps = allApps.filter(
    (a) => String(a.positionId) === String(position.id) && a.status !== 'draft'
  );
  const extractionByAppId = new Map(allExtractions.map((e) => [String(e.applicationId), e]));
  const results = [];

  async function rescoreSingle(application) {
    try {
      let extraction = extractionByAppId.get(String(application.id)) || null;
      if (!extraction && application.cvId) {
        try {
          const parsed = await parseCvForApplication(application);
          extraction = await extractionsRepository.upsert(parsed);
        } catch (parseErr) {
          console.error(`Could not parse CV for ${application.id} during criteria rescore:`, parseErr.message);
        }
      }
      const effectiveExtraction = extraction || {
        text: '',
        extracted: {},
        needsManualReview: !application.cvId,
      };
      const fallback = createFallbackScreening({
        application,
        position,
        criteria,
        extraction: effectiveExtraction,
      });
      const screening = await enrichScreeningWithGemini({
        application,
        position,
        extraction: effectiveExtraction,
        fallback,
      });
      const savedScreening = await screeningsRepository.upsert({
        applicationId: application.id,
        positionId: position.id,
        ...screening,
        finalScore: screening.score,
        requestedBy,
        extractionId: extraction?.id || null,
      });
      await applicationsRepository.update(application.id, {
        screeningStatus: 'completed',
        screeningError: null,
        screeningScore: savedScreening.score,
        screeningProvider: savedScreening.provider,
        screeningCompletedAt: savedScreening.screenedAt,
        flags: {
          ...(application.flags || {}),
          priority: savedScreening.score >= Number(criteria.autoFlagThreshold ?? 80),
          needsManualReview: Boolean(effectiveExtraction.needsManualReview),
        },
      });
      return {
        applicationId: application.id,
        score: savedScreening.score,
        recommendation: savedScreening.recommendation,
      };
    } catch (err) {
      console.error(`Failed to rescore application ${application.id}:`, err.message);
      return null;
    }
  }

  const CHUNK_SIZE = 4;
  for (let i = 0; i < targetApps.length; i += CHUNK_SIZE) {
    const chunk = targetApps.slice(i, i + CHUNK_SIZE);
    const chunkResults = await Promise.all(chunk.map(rescoreSingle));
    for (const r of chunkResults) {
      if (r) results.push(r);
    }
  }

  return {
    positionId: position.id,
    rescoredCount: results.length,
    results,
  };
}
