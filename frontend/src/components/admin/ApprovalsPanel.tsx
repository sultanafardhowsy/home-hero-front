"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, FileText, ShieldCheck, X } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useI18n } from "@/lib/i18n";
import { ApiError, apiFetch, Approval, openPrivateFile } from "@/lib/api";
import { EmptyState, Notice, Panel, RowButton } from "@/components/dashboard/ui";

type Status = "pending" | "rejected" | "draft";
interface Applicant extends Approval {
  _id: string;
  businessName: string;
  serviceArea?: string;
  experience?: string;
  bio?: string;
  listings: number;
  createdAt: string;
  user: { name: string; email: string; phone?: string };
}

/** Admin: providers waiting for their one-time approval. */
export default function ApprovalsPanel() {
  const { t } = useLanguage();
  const i = useI18n();
  const a = t.adm;
  const [status, setStatus] = useState<Status>("pending");
  const [rows, setRows] = useState<{ key: Status; list: Applicant[] } | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const load = useCallback(() => {
    apiFetch<Applicant[]>(`/api/admin/approvals?status=${status}`)
      .then((list) => setRows({ key: status, list }))
      .catch((e) => setNotice({ kind: "error", text: (e as ApiError).message }));
  }, [status]);
  useEffect(load, [load]);

  const decide = async (p: Applicant, decision: "approve" | "reject") => {
    if (decision === "approve" && !confirm(a.confirmApprove.replace("{name}", p.businessName))) return;
    setBusy(p._id);
    try {
      await apiFetch(`/api/admin/providers/${p._id}/approval`, { method: "PATCH", body: { decision, note: notes[p._id] || "" } });
      setRejecting(null);
      load();
    } catch (e) {
      setNotice({ kind: "error", text: (e as ApiError).message });
    } finally {
      setBusy(null);
    }
  };

  const list = rows?.key === status ? rows.list : null;

  return (
    <Panel
      icon={ShieldCheck}
      title={a.pendingTitle}
      subtitle={list ? i.num(list.length) : undefined}
      action={
        <select
          aria-label={a.pendingTitle}
          value={status}
          onChange={(e) => setStatus(e.target.value as Status)}
          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          {(["pending", "rejected", "draft"] as Status[]).map((s) => (
            <option key={s} value={s}>
              {a.statusFilter[s]}
            </option>
          ))}
        </select>
      }
      bodyClassName="p-0"
    >
      {notice && (
        <div className="p-4">
          <Notice kind={notice.kind} text={notice.text} onClose={() => setNotice(null)} />
        </div>
      )}
      {!list ? (
        <p className="p-5 text-sm text-slate-500">{t.common.loading}</p>
      ) : list.length === 0 ? (
        <EmptyState icon={ShieldCheck} title={a.noneWaiting} />
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {list.map((p) => (
            <li key={p._id} className="space-y-3 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{p.businessName}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    {p.user?.name} · {p.user?.email}
                    {p.user?.phone ? ` · ${p.user.phone}` : ""}
                  </p>
                  <p className="text-xs text-slate-500">
                    {[p.serviceArea, p.experience, a.servicesCount.replace("{n}", i.num(p.listings)), p.submittedAt && a.submitted.replace("{date}", i.date(p.submittedAt))]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                {status !== "draft" && (
                  <div className="flex gap-2">
                    <RowButton variant="success" disabled={busy !== null} onClick={() => decide(p, "approve")}>
                      <CheckCircle2 className="h-4 w-4" /> {a.approve}
                    </RowButton>
                    {status === "pending" && (
                      <RowButton variant="danger" disabled={busy !== null} onClick={() => setRejecting(rejecting === p._id ? null : p._id)}>
                        <X className="h-4 w-4" /> {a.reject}
                      </RowButton>
                    )}
                  </div>
                )}
              </div>
              {p.bio && <p className="text-sm text-slate-600 dark:text-slate-300">{p.bio}</p>}
              {p.approvalNote && <p className="rounded-lg bg-rose-50 p-2 text-sm text-rose-800">{p.approvalNote}</p>}
              <div className="flex flex-wrap gap-2">
                {p.documents.length === 0 ? (
                  <span className="text-xs text-slate-500">{a.noDocs}</span>
                ) : (
                  p.documents.map((d) => (
                    <button
                      key={d._id}
                      type="button"
                      onClick={() => openPrivateFile(`/api/providers/${p._id}/documents/${d._id}`).catch(() => setNotice({ kind: "error", text: t.ui.connectionError }))}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-1.5 text-sm font-medium text-teal-700 ring-1 ring-slate-200 hover:bg-teal-50 dark:bg-slate-800 dark:ring-slate-700"
                    >
                      <FileText className="h-4 w-4" /> {a.kinds[d.kind]}
                    </button>
                  ))
                )}
              </div>
              {rejecting === p._id && (
                <div className="space-y-2">
                  <textarea
                    aria-label={a.rejectNote}
                    rows={2}
                    value={notes[p._id] || ""}
                    onChange={(e) => setNotes({ ...notes, [p._id]: e.target.value })}
                    placeholder={a.rejectNote}
                    className="w-full rounded-lg border border-slate-200 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                  <RowButton variant="danger" disabled={busy !== null || !(notes[p._id] || "").trim()} onClick={() => decide(p, "reject")}>
                    {a.reject}
                  </RowButton>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
