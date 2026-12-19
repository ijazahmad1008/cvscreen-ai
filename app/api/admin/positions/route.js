import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth/guards';
import { positionsRepository, applicationsRepository } from '@/lib/repositories';

const clean = (v) => typeof v === 'string' ? v.trim() : '';
const validStatuses = ['draft', 'open', 'closed'];
function validate(input, partial = false) {
  const errors = {};
  const required = ['title', 'department', 'location', 'workMode', 'duration', 'deadline', 'description'];
  for (const key of required) if ((!partial || input[key] !== undefined) && !clean(input[key])) errors[key] = `${key} is required`;
  if (input.openings !== undefined && (!Number.isInteger(Number(input.openings)) || Number(input.openings) < 1 || Number(input.openings) > 10000)) errors.openings = 'Openings must be a whole number from 1 to 10,000';
  if (input.status !== undefined && !validStatuses.includes(input.status)) errors.status = 'Invalid position status';
  for (const key of ['requiredSkills', 'preferredSkills']) if (input[key] !== undefined && (!Array.isArray(input[key]) || input[key].some((s) => typeof s !== 'string'))) errors[key] = 'Skills must be a list of text values';
  return errors;
}
export async function GET() {
  try { await requireRole(['hr']); return NextResponse.json({ positions: await positionsRepository.getAll() }); }
  catch (e) { return NextResponse.json({ error: e.message }, { status: e.status || 500 }); }
}
export async function POST(req) {
  try {
    const user = await requireRole(['hr']);
    const body = await req.json(); if (!body || typeof body !== 'object' || Array.isArray(body)) return NextResponse.json({ error: 'Invalid position data.' }, { status: 400 }); const errors = validate(body);
    if (Object.keys(errors).length) return NextResponse.json({ error: 'Please correct the highlighted fields.', errors }, { status: 400 });
    const status = body.status || 'draft';
    const position = await positionsRepository.create({
      title: clean(body.title), department: clean(body.department), location: clean(body.location),
      workMode: clean(body.workMode), duration: clean(body.duration), timing: clean(body.timing),
      openings: Number(body.openings || 1),
      deadline: clean(body.deadline), stipend: clean(body.stipend), description: clean(body.description),
      responsibilities: clean(body.responsibilities), eligibility: clean(body.eligibility),
      requiredSkills: [...new Set((body.requiredSkills || []).map(s => s.trim()).filter(Boolean))],
      preferredSkills: [...new Set((body.preferredSkills || []).map(s => s.trim()).filter(Boolean))],
      status, createdBy: user.id,
    });
    return NextResponse.json({ position }, { status: 201 });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: e.status || 500 }); }
}
