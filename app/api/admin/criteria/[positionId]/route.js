import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth/guards';
import { criteriaRepository, positionsRepository } from '@/lib/repositories';
import { rescorePositionApplications } from '@/lib/services/screeningPipeline';

export const runtime = 'nodejs';

const KEYS = ['education','skills','projects','experience','certifications'];
const LABELS = { education:'Education & Academics', skills:'Technical Skills & Tools', projects:'Projects & Coursework', experience:'Internship / Experience', certifications:'Certifications & Courses' };
export async function GET(req, { params }) { params = await params;
  try {
    await requireRole(['hr','admin']);
    const position = await positionsRepository.getById(params.positionId);
    if (!position) return NextResponse.json({ error: 'Position not found.' }, { status: 404 });
    return NextResponse.json({ criteria: await criteriaRepository.getByPositionId(params.positionId) });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: e.status || 500 }); }
}
export async function PUT(req, { params }) { params = await params;
  try {
    const user = await requireRole(['hr','admin']);
    const position = await positionsRepository.getById(params.positionId);
    if (!position) return NextResponse.json({ error: 'Position not found.' }, { status: 404 });
    const body = await req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body) || !Array.isArray(body.items) || body.items.length !== KEYS.length) return NextResponse.json({ error: 'All five evaluation criteria must be provided.' }, { status: 400 });
    if (body.items.some(item => !item || typeof item !== 'object' || Array.isArray(item))) return NextResponse.json({ error: 'Each criterion must be a valid object.' }, { status: 400 });
    const items = body.items.map(item => ({ key: item.key, label: LABELS[item.key], weight: Number(item.weight), enabled: item.enabled === true }));
    if (items.some((item, i) => item.key !== KEYS[i] || !Number.isInteger(item.weight) || item.weight < 0 || item.weight > 100 || typeof body.items[i].enabled !== 'boolean')) return NextResponse.json({ error: 'Each criterion must have a valid whole-number weight from 0 to 100 and an enabled/disabled setting.' }, { status: 400 });
    const total = items.reduce((sum, item) => sum + item.weight, 0);
    if (total !== 100) return NextResponse.json({ error: `Criterion weights must total exactly 100%. Current total: ${total}%.` }, { status: 400 });
    const threshold = Number(body.autoFlagThreshold);
    if (!Number.isInteger(threshold) || threshold < 0 || threshold > 100) return NextResponse.json({ error: 'Priority threshold must be a whole number from 0 to 100.' }, { status: 400 });
    const criteria = await criteriaRepository.setForPosition(params.positionId, { items, autoFlagThreshold: threshold });
    const rescore = await rescorePositionApplications(params.positionId, { requestedBy: user?.id || 'criteria-update' });
    const message = rescore.rescoredCount > 0
      ? `Evaluation criteria saved and ${rescore.rescoredCount} candidate(s) automatically re-scored with the new weights.`
      : 'Evaluation criteria saved successfully.';
    return NextResponse.json({ criteria, rescoredCount: rescore.rescoredCount, results: rescore.results, message });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: e.status || 500 }); }
}
