import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth/guards';
import { positionsRepository, criteriaRepository } from '@/lib/repositories';
const fields = ['title','department','location','workMode','duration','timing','openings','deadline','stipend','description','responsibilities','eligibility','requiredSkills','preferredSkills','status'];
export async function PATCH(req, { params }) { params = await params;
  try {
    await requireRole(['hr']);
    const body = await req.json(); if (!body || typeof body !== 'object' || Array.isArray(body)) return NextResponse.json({ error: 'Invalid position data.' }, { status: 400 }); const updates = Object.fromEntries(Object.entries(body).filter(([k]) => fields.includes(k)));
    if (!Object.keys(updates).length) return NextResponse.json({ error: 'No valid fields supplied.' }, { status: 400 });
    for (const k of ['title','department','location','workMode','duration','deadline','description']) if (k in updates && (typeof updates[k] !== 'string' || !updates[k].trim())) return NextResponse.json({ error: `${k} is required.` }, { status: 400 });
    if ('openings' in updates && (!Number.isInteger(Number(updates.openings)) || Number(updates.openings) < 1 || Number(updates.openings) > 10000)) return NextResponse.json({ error: 'Openings must be a whole number from 1 to 10,000.' }, { status: 400 });
    for (const key of ['requiredSkills', 'preferredSkills']) {
      if (key in updates && (!Array.isArray(updates[key]) || updates[key].some((skill) => typeof skill !== 'string'))) return NextResponse.json({ error: `${key} must be a list of text values.` }, { status: 400 });
      if (key in updates) updates[key] = [...new Set(updates[key].map((skill) => skill.trim()).filter(Boolean))];
    }
    if ('status' in updates && !['draft','open','closed'].includes(updates.status)) return NextResponse.json({ error: 'Invalid status.' }, { status: 400 });
    const current = await positionsRepository.getById(params.id);
    if (!current) return NextResponse.json({ error: 'Position not found.' }, { status: 404 });
    const position = await positionsRepository.update(params.id, updates);
    return NextResponse.json({ position });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: e.status || 500 }); }
}
export async function DELETE(req, { params }) { params = await params;
  try {
    await requireRole(['hr']);
    const current = await positionsRepository.getById(params.id);
    if (!current) return NextResponse.json({ error: 'Position not found.' }, { status: 404 });
    await positionsRepository.delete(params.id);
    try {
      const allCriteria = await criteriaRepository.getAll();
      await criteriaRepository.saveAll(allCriteria.filter((c) => String(c.positionId) !== String(params.id)));
    } catch {}
    return NextResponse.json({ success: true });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: e.status || 500 }); }
}
