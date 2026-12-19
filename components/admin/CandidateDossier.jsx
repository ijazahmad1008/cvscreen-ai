"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CircleArrowLeft, MoveRight, Mail, Phone, MapPin, Sparkles, RefreshCw, Download, CheckCircle2, AlertCircle, Trash2 } from "lucide-react";
import { tokenizeHighlightedCvText } from "@/lib/utils/cvHighlight";
import { formatPktDateTime } from "@/lib/utils/timezone";
import { HrStatusBadge, ConfirmDialog, DataSkeleton, SurfaceCard } from "@/components/admin/AdminUI";

const HIGHLIGHT_STYLES = {
  gpa: "bg-amber-200 text-slate-950 dark:bg-amber-400 dark:text-slate-950 font-bold px-1 py-0.5 rounded",
  skill: "bg-emerald-200 text-slate-950 dark:bg-emerald-400 dark:text-slate-950 font-semibold px-1 py-0.5 rounded",
  education: "bg-violet-200 text-slate-950 dark:bg-violet-300 dark:text-slate-950 font-semibold px-1 py-0.5 rounded",
  contact: "bg-sky-200 text-slate-950 dark:bg-sky-300 dark:text-slate-950 font-medium px-1 py-0.5 rounded",
};

const recommendationLabels = {
  priority_review: { text: "Strong Match (Priority Review)", tone: "bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-700/60" },
  review: { text: "Potential Fit (Recommended for Review)", tone: "bg-sky-100 text-sky-900 border-sky-300 dark:bg-sky-950/70 dark:text-sky-200 dark:border-sky-700/60" },
  manual_review: { text: "Manual HR Review Recommended", tone: "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-700/60" },
};
const labels = {
  submitted: "Submitted",
  ai_screening: "AI Screening",
  in_review: "In Review",
  shortlisted: "Shortlisted",
  interview: "Interview",
  selected: "Hired",
  rejected: "Rejected",
};
const next = {
  submitted: ["ai_screening", "in_review", "rejected"],
  ai_screening: ["in_review", "rejected"],
  in_review: ["shortlisted", "rejected"],
  shortlisted: ["interview", "rejected"],
  interview: ["selected", "rejected"],
  selected: [],
  rejected: [],
};
export default function CandidateDossier({ id }) {
  const router = useRouter();
  const [data, setData] = useState(null),
    [tab, setTab] = useState("Overview"),
    [note, setNote] = useState(""),
    [reason, setReason] = useState(""),
    [targetStatus, setTargetStatus] = useState(""),
    [highlightCv, setHighlightCv] = useState(true),
    [confirmDelete, setConfirmDelete] = useState(false),
    [deleting, setDeleting] = useState(false),
    [message, setMessage] = useState("");
  async function load() {
    const r = await fetch(`/api/admin/candidates/${id}`, { cache: "no-store" });
    const d = await r.json();
    if (r.ok) {
      setData(d);
      setTargetStatus(d.candidate?.status || "");
    } else setMessage(d.error);
  }
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  async function act(body) {
    setMessage("");
    const r = await fetch(`/api/admin/candidates/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const d = await r.json();
    setMessage(r.ok ? d.message || "Saved." : d.error);
    if (r.ok) load();
  }
  function removeApplication() {
    setConfirmDelete(true);
  }
  async function confirmRemoveApplication() {
    setDeleting(true);
    setMessage("");
    try {
      const r = await fetch(`/api/admin/candidates/${id}`, { method: "DELETE" });
      const d = await r.json();
      if (r.ok) {
        router.push("/admin/candidates");
        router.refresh();
      } else {
        setMessage(d.error || "Could not delete application.");
      }
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  }
  if (!data)
    return (
      <SurfaceCard className="overflow-hidden">
        {message ? (
          <div className="p-8 text-sm text-[var(--danger-fg)]">{message}</div>
        ) : (
          <DataSkeleton rows={5} />
        )}
      </SurfaceCard>
    );
  const { candidate: a, position: p, screenings = [], extraction: e, notes = [], events = [] } = data;
  const s = screenings[0];
  const score = s?.finalScore ?? s?.score ?? a.screeningScore;
  const resumeUrl = a.cvId ? `/api/applications/cv/${a.cvId}` : null;
  const highlightSkills = [
    ...(a.skills || []),
    ...(p?.requiredSkills || []),
    ...(p?.preferredSkills || []),
    ...(e?.extracted?.skills || []),
  ];
  const cvTokens = e?.text ? tokenizeHighlightedCvText(e.text, highlightSkills) : [];
  return (
    <div className="space-y-6">
      <Link href="/admin/candidates" className="group inline-flex items-center gap-2 text-sm font-semibold text-blue-700 dark:text-sky-300 hover:underline">
        <CircleArrowLeft size={17} className="transition-transform group-hover:-translate-x-0.5" /> Candidates
      </Link>
      <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex gap-4 items-center">
            <div className="h-16 w-16 rounded-2xl bg-blue-600 text-white shadow-sm grid place-items-center text-2xl font-black">
              {(a.personal?.name || "C")
                .split(" ")
                .map((x) => x[0])
                .slice(0, 2)
                .join("")}
            </div>
            <div>
              <h1 className="text-2xl font-black text-[var(--text-main)]">{a.personal?.name}</h1>
              <p className="text-sm text-[var(--text-muted)]">
                {p?.title || "Applicant"} · {a.trackingId}
              </p>
              <div className="flex flex-wrap gap-3 mt-2 text-xs text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1">
                  <Mail size={13} />
                  {a.personal?.email}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Phone size={13} />
                  {a.personal?.phone || "No phone"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin size={13} />
                  {a.personal?.location || a.personal?.city || "—"}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-center rounded-xl bg-slate-900 text-white dark:bg-slate-800 dark:text-white border border-slate-700 px-4 py-2 shadow-sm">
              <div className="text-2xl font-black">
                {score ?? "—"}
                {score != null ? "%" : ""}
              </div>
              <div className="text-[10px] uppercase font-bold tracking-wider text-slate-300">Advisory match</div>
            </div>
            <HrStatusBadge status={a.status} className="px-3 py-1.5 text-xs" />
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {(next[a.status] || []).map((st) => (
            <button
              key={st}
              onClick={() =>
                st === "rejected"
                  ? act({ action: "status", status: st, reason })
                  : act({ action: "status", status: st })
              }
              className={`rounded-lg px-3 py-2 text-xs font-bold ${st === "rejected" ? "bg-rose-600 hover:bg-rose-700 text-white" : "bg-blue-600 hover:bg-blue-700 text-white"}`}
            >
              {st === "rejected" ? "Reject" : `Move to ${labels[st]}`}
            </button>
          ))}
          <select
            aria-label="Set candidate status"
            value={targetStatus}
            onChange={(ev) => setTargetStatus(ev.target.value)}
            className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-main)] px-2.5 py-2 text-xs"
          >
            {Object.entries(labels).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!targetStatus || targetStatus === a.status}
            onClick={() =>
              targetStatus === "rejected"
                ? act({ action: "status", status: targetStatus, reason })
                : act({ action: "status", status: targetStatus })
            }
            className="rounded-lg border border-[var(--surface-border)] px-3 py-2 text-xs font-bold text-[var(--text-main)] hover:bg-[var(--surface-muted)] disabled:opacity-40"
          >
            Set Status
          </button>
          <select
            aria-label="Rejection reason"
            value={reason}
            onChange={(ev) => setReason(ev.target.value)}
            className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-main)] px-2.5 py-2 text-xs"
          >
            <option value="">Rejection reason…</option>
            {[
              "Skills mismatch",
              "Insufficient experience",
              "Academic requirements not met",
              "Position filled",
              "Other",
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={removeApplication}
            className="sm:ml-auto inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40"
          >
            <Trash2 size={14} /> Delete Application
          </button>
        </div>
      </section>
      {message && (
        <p className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] px-4 py-2.5 text-sm font-medium text-blue-700 dark:text-sky-300">
          {message}
        </p>
      )}
      <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto gap-1 border-b border-[var(--surface-border)]">
        {["Overview", "Resume", "AI Analysis", "Internal Notes"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3.5 sm:px-4 py-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors ${
              tab === t
                ? "border-blue-600 dark:border-sky-400 text-blue-700 dark:text-sky-300"
                : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "Overview" && (
        <div className="grid lg:grid-cols-2 gap-4">
          <Panel title="Professional summary">
            <p className="text-sm leading-7 text-[var(--text-main)]">{a.coverNote || "No professional summary supplied."}</p>
          </Panel>
          <Panel title="Education">
            <p className="font-bold text-[var(--text-main)]">{a.education?.degree || "—"}</p>
            <p className="text-sm text-[var(--text-muted)]">{a.education?.university || "University not provided"}</p>
            <p className="text-sm mt-2 text-[var(--text-main)]">
              Graduation: {a.education?.graduationYear || a.education?.year || "—"} · CGPA:{" "}
              <span className="inline-block rounded bg-amber-200 dark:bg-amber-400 text-slate-950 font-bold px-1.5 py-0.5 text-xs">
                {a.education?.cgpa || "—"}
              </span>
            </p>
          </Panel>
          <Panel title="Experience timeline">
            {(a.experience || []).length ? (
              (a.experience || []).map((x, i) => (
                <div key={i} className="border-l-2 border-slate-300 dark:border-slate-600 pl-4 pb-4">
                  <b className="text-sm text-[var(--text-main)]">{x.role}</b>
                  <p className="text-sm text-[var(--text-muted)]">
                    {x.organization} · {x.duration}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-sm text-[var(--text-muted)]">No experience listed.</p>
            )}
          </Panel>
          <Panel title="Skills">
            <div className="flex flex-wrap gap-2">
              {(a.skills || []).map((x) => (
                <span
                  key={x}
                  className="rounded-full bg-slate-100 text-slate-900 border border-slate-300 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-600 px-3 py-1 text-xs font-semibold"
                >
                  {x}
                </span>
              ))}
            </div>
          </Panel>
          <Panel title="Projects">
            {(a.projects?.length ? a.projects : e?.extracted?.projects || []).length ? (
              <div className="space-y-3">
                {(a.projects?.length ? a.projects : e?.extracted?.projects || []).map((proj, i) =>
                  typeof proj === "string" ? (
                    <p key={i} className="text-sm text-[var(--text-main)]">{proj}</p>
                  ) : (
                    <div key={i} className="border-b border-[var(--surface-border)] pb-2 last:border-0">
                      <p className="text-sm font-semibold text-[var(--text-main)]">{proj.name || "Project"}</p>
                      {proj.description && proj.description !== proj.name && (
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">{proj.description}</p>
                      )}
                      {proj.link && <p className="text-xs text-blue-700 dark:text-sky-300 mt-0.5 truncate">{proj.link}</p>}
                    </div>
                  )
                )}
              </div>
            ) : (
              <p className="text-sm text-[var(--text-muted)]">No projects listed.</p>
            )}
          </Panel>
          <Panel title="Certifications">
            {(a.certifications?.length ? a.certifications : e?.extracted?.certifications || []).length ? (
              <ul className="list-disc pl-5 text-sm space-y-1 text-[var(--text-main)]">
                {(a.certifications?.length ? a.certifications : e?.extracted?.certifications || []).map((c, i) => (
                  <li key={i}>{typeof c === "string" ? c : c?.name || JSON.stringify(c)}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[var(--text-muted)]">No certifications listed.</p>
            )}
          </Panel>
        </div>
      )}
      {tab === "Resume" && (
        <div className="grid lg:grid-cols-2 gap-4">
          <Panel title="Original resume">
            {resumeUrl ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <p className="text-xs text-[var(--text-muted)]">{a.cvName || "Uploaded CV"}</p>
                  <a
                    href={resumeUrl}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Download size={13} /> Download Original CV
                  </a>
                </div>
                {a.cvName?.toLowerCase().endsWith(".pdf") ? (
                  <iframe
                    title="Candidate resume"
                    src={`${resumeUrl}?inline=1`}
                    className="w-full h-[420px] sm:h-[680px] rounded-xl border border-[var(--surface-border)] bg-white"
                  />
                ) : (
                  <div className="rounded-xl border border-[var(--surface-border)] p-6 text-sm text-[var(--text-main)]">
                    DOCX preview is shown in the extracted-text panel. Use the Download button above to open the original file.
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-[var(--text-muted)]">No resume file attached.</p>
            )}
          </Panel>
          <Panel title="Extracted text (Key Evidence Highlighted)">
            {e?.text ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--surface-border)]">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="rounded px-2 py-0.5 font-bold bg-amber-200 dark:bg-amber-400 text-slate-950">GPA / Score</span>
                    <span className="rounded px-2 py-0.5 font-semibold bg-emerald-200 dark:bg-emerald-400 text-slate-950">Skills</span>
                    <span className="rounded px-2 py-0.5 font-semibold bg-violet-200 dark:bg-violet-300 text-slate-950">Education</span>
                    <span className="rounded px-2 py-0.5 font-medium bg-sky-200 dark:bg-sky-300 text-slate-950">Contact / Links</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHighlightCv((v) => !v)}
                    className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-main)]"
                  >
                    {highlightCv ? "Show Raw Text" : "Highlight Key Info"}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap text-xs leading-6 max-h-[640px] overflow-auto font-mono text-[var(--text-main)] bg-[var(--bg-app)] border border-[var(--surface-border)] rounded-xl p-4">
                  {highlightCv
                    ? cvTokens.map((tok, idx) =>
                        tok.type === "plain" ? (
                          <span key={idx}>{tok.text}</span>
                        ) : (
                          <mark key={idx} className={HIGHLIGHT_STYLES[tok.type] || ""}>
                            {tok.text}
                          </mark>
                        )
                      )
                    : e.text}
                </pre>
              </div>
            ) : (
              <p className="text-sm text-[var(--text-muted)]">No extracted resume text available.</p>
            )}
          </Panel>
        </div>
      )}
      {tab === "AI Analysis" && (() => {
        const recMeta = s?.recommendation ? recommendationLabels[s.recommendation] : null;
        const breakdownItems = Array.isArray(s?.breakdown) && s.breakdown.length
          ? s.breakdown
          : Object.entries(s?.components || {}).map(([k, v]) => ({ key: k, label: k, weight: null, score: Number(v) || 0, points: null }));
        const skillsCriterion = Array.isArray(s?.breakdown) ? s.breakdown.find((b) => b.key === "skills") : null;
        const skillRows = skillsCriterion
          ? [
              ...(skillsCriterion.matched || []).map((name) => ({ name, matched: true })),
              ...(skillsCriterion.missing || []).map((name) => ({ name, matched: false })),
            ]
          : Object.entries(s?.skillMatch || {}).map(([name, val]) => ({ name, score: val, matched: Number(val) >= 50 }));
        return (
        <div className="space-y-4">
          <Panel title="AI candidate summary & recommendation">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {recMeta && (
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${recMeta.tone}`}>
                  {recMeta.text}
                </span>
              )}
              {s?.provider && (
                <span className="rounded-full border border-[var(--surface-border)] bg-[var(--surface-muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-main)]">
                  Engine: {s.provider === "gemini-assisted" ? "Gemini AI + Position Criteria" : "Automated Criteria Engine"}
                </span>
              )}
              {a.screeningStatus && (
                <span className="rounded-full border border-[var(--surface-border)] bg-[var(--surface-muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-main)] capitalize">
                  Status: {a.screeningStatus}
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Sparkles className="text-blue-700 dark:text-sky-300 shrink-0" />
              <p className="text-sm leading-7 text-[var(--text-main)]">{s?.summary || "AI analysis has not been generated yet."}</p>
            </div>
            {a.screeningError && (
              <p className="mt-2 text-xs text-rose-700 dark:text-rose-300">Last screening error: {a.screeningError}</p>
            )}
            <button
              onClick={() => act({ action: "rescreen" })}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-white text-xs font-bold"
            >
              <RefreshCw size={14} /> Re-screen candidate
            </button>
          </Panel>
          <div className="grid md:grid-cols-2 gap-4">
            <Panel title="Criterion breakdown">
              {breakdownItems.length ? breakdownItems.map((item) => (
                <div key={item.key} className="mb-4 last:mb-0">
                  <div className="flex justify-between text-xs mb-1.5 gap-2 text-[var(--text-main)]">
                    <span className="capitalize font-semibold">
                      {item.label}
                      {item.weight != null && <span className="text-[var(--text-muted)] font-normal"> (weight {item.weight}%)</span>}
                    </span>
                    <b className="text-slate-900 dark:text-white">
                      {item.score}%
                      {item.points != null && <span className="text-[var(--text-muted)] font-normal"> · {item.points} pts</span>}
                    </b>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 border border-slate-300/60 dark:border-slate-700 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-600 dark:bg-sky-400"
                      style={{ width: `${Math.min(100, Number(item.score) || 0)}%` }}
                    />
                  </div>
                </div>
              )) : <p className="text-sm text-[var(--text-muted)]">No criterion breakdown available yet.</p>}
            </Panel>
            <Panel title="Skill match matrix">
              {skillRows.length ? skillRows.map((row) => (
                <div key={row.name} className="flex items-center justify-between border-b border-[var(--surface-border)] py-2 text-sm last:border-0 text-[var(--text-main)]">
                  <span className="font-medium">{row.name}</span>
                  {row.score != null ? (
                    <b>{row.score}%</b>
                  ) : row.matched ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200 px-2.5 py-0.5 text-xs font-semibold">
                      <CheckCircle2 size={13} /> Matched
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 text-rose-900 dark:bg-rose-950/70 dark:text-rose-200 px-2.5 py-0.5 text-xs font-semibold">
                      <AlertCircle size={13} /> Missing
                    </span>
                  )}
                </div>
              )) : <p className="text-sm text-[var(--text-muted)]">No position skills configured for matching.</p>}
            </Panel>
            <Panel title="AI strengths">
              {(s?.strengths || []).length ? (
                <ul className="list-disc pl-5 text-sm space-y-2 text-[var(--text-main)]">
                  {(s?.strengths || []).map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ul>
              ) : <p className="text-sm text-[var(--text-muted)]">No strengths recorded yet.</p>}
            </Panel>
            <Panel title="Gaps to explore">
              {(s?.gaps || []).length ? (
                <ul className="list-disc pl-5 text-sm space-y-2 text-[var(--text-main)]">
                  {(s?.gaps || []).map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ul>
              ) : <p className="text-sm text-[var(--text-muted)]">No gaps detected.</p>}
            </Panel>
          </div>
        </div>
        );
      })()}
      {tab === "Internal Notes" && (
        <div className="space-y-4">
          <Panel title="Add internal note">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows="3"
              className="w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-main)] p-3 text-sm"
              placeholder="Share feedback with the hiring team…"
            />
            <button
              onClick={async () => {
                await act({ action: "note", content: note });
                setNote("");
              }}
              className="mt-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-white text-xs font-bold"
            >
              Add note
            </button>
          </Panel>
          <Panel title="Team notes">
            {notes.length ? (
              notes.map((n) => (
                <div key={n.id} className="border-b border-[var(--surface-border)] py-3">
                  <div className="flex justify-between text-xs">
                    <b className="text-[var(--text-main)]">{n.authorName || "HR team"}</b>
                    <span className="text-[var(--text-muted)]">{formatPktDateTime(n.createdAt)}</span>
                  </div>
                  <p className="text-sm mt-2 whitespace-pre-wrap text-[var(--text-main)]">{n.content}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-[var(--text-muted)]">No internal notes yet.</p>
            )}
          </Panel>
          <Panel title="Status history">
            {events.map((ev, i) => (
              <div key={ev.id || i} className="text-sm py-2 border-b border-[var(--surface-border)] text-[var(--text-main)]">
                {labels[ev.from] || ev.from} <MoveRight className="inline w-3.5 h-3.5 mx-1 text-[var(--text-subtle)]" /> <b>{labels[ev.to] || ev.to}</b>{" "}
                <span className="text-xs text-[var(--text-muted)]">
                  {formatPktDateTime(ev.createdAt)} {ev.reason && `· ${ev.reason}`}
                </span>
              </div>
            ))}
          </Panel>
        </div>
      )}
      <ConfirmDialog
        open={confirmDelete}
        title="Delete candidate application?"
        description="This permanently deletes this candidate application, CV file, AI screening records, notes, and scheduled interviews. This action cannot be undone."
        confirmLabel="Permanently Delete"
        variant="danger"
        busy={deleting}
        onConfirm={confirmRemoveApplication}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
function Panel({ title, children }) {
  return (
    <section className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-5 shadow-soft">
      <h2 className="text-[15px] font-semibold mb-4 text-[var(--text-main)]">{title}</h2>
      {children}
    </section>
  );
}
