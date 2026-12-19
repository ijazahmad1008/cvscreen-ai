import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/guards';
import { applicationsRepository, screeningsRepository } from '@/lib/repositories';
import { enqueueScreening, getScreeningQueueState } from '@/lib/services/screeningQueue';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
    if (!['admin', 'hr'].includes(user.role)) return NextResponse.json({ error: 'Access denied.' }, { status: 403 });
    const [applications, screenings] = await Promise.all([
      applicationsRepository.getAll(), screeningsRepository.getAll(),
    ]);
    return NextResponse.json({
      queue: getScreeningQueueState(),
      totals: {
        submittedWithCv: applications.filter((a) => a.status !== 'draft' && a.cvId).length,
        completed: applications.filter((a) => a.screeningStatus === 'completed').length,
        processing: applications.filter((a) => a.screeningStatus === 'processing').length,
        failed: applications.filter((a) => a.screeningStatus === 'failed').length,
        screenings: screenings.length,
      },
    });
  } catch (error) {
    console.error('Screening status error:', error);
    return NextResponse.json({ error: 'Could not load screening status.' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
    if (!['admin', 'hr'].includes(user.role)) return NextResponse.json({ error: 'Access denied.' }, { status: 403 });
    const body = await request.json().catch(() => ({}));
    if (body.applicationId) {
      const application = await applicationsRepository.getById(body.applicationId);
      if (!application || application.status === 'draft') {
        return NextResponse.json({ error: 'Submitted application not found.' }, { status: 404 });
      }
      if (!application.cvId) return NextResponse.json({ error: 'This application has no uploaded CV.' }, { status: 400 });
      const result = await enqueueScreening(application.id, { requestedBy: user.id });
      return NextResponse.json({ message: 'Screening completed.', result });
    }

    const applications = await applicationsRepository.getAll();
    const eligible = applications.filter((application) =>
      application.status !== 'draft' && application.cvId &&
      (body.retryFailed === true
        ? application.screeningStatus === 'failed'
        : !['completed', 'processing'].includes(application.screeningStatus))
    );
    const results = [];
    const errors = [];
    for (const application of eligible) {
      try {
        results.push(await enqueueScreening(application.id, { requestedBy: user.id }));
      } catch (error) {
        errors.push({ applicationId: application.id, error: error.message });
      }
    }
    return NextResponse.json({
      message: `Processed ${results.length} application(s).`,
      queuedCount: eligible.length,
      results,
      errors,
      queue: getScreeningQueueState(),
    });
  } catch (error) {
    console.error('Screening run error:', error);
    return NextResponse.json({ error: error.message || 'Could not run screening.' }, { status: 500 });
  }
}
