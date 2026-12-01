"use client";

import { useRef, useState } from "react";
import { CheckCircle2, FileText, Hourglass, ShieldAlert, ShieldCheck, Trash2, Upload } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useI18n } from "@/lib/i18n";
import { ApiError, apiFetch, apiUpload, Approval, DocumentKind, openPrivateFile } from "@/lib/api";
import { Panel, RowButton } from "@/components/dashboard/ui";

const KINDS: DocumentKind[] = ["national_id", "trade_license", "certificate", "other"];

/**
 * Shown to providers who aren't approved yet: upload documents, send them for
 * review, and see the result (or what to fix).
 */
export default function ApprovalCard({
  providerId,
  approval,
  onChange,
}: {
  providerId: string;
  approval: Approval;
  onChange: (a: Approval) => void;
}) {
  const { t } = useLanguage();
  const i = useI18n();
  const a = t.adm;
  const fileRef = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<DocumentKind>("national_id");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const status = approval.approvalStatus;
  const locked = status === "pending" || status === "approved";

  const run = async (fn: () => Promise<Approval>) => {
    setBusy(true);
    setError(null);
    try {
      onChange(await fn());
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setBusy(false);
    }
  };

  const upload = (file: File | undefined) => {
    if (!file) return;
    run(() => apiUpload<Approval>("/api/providers/me/documents", file, "file", { kind }));
    if (fileRef.current) fileRef.current.value = "";
  };

  const tone = status === "rejected" ? "rose" : status === "pending" ? "amber" : "teal";
  const Icon = status === "rejected" ? ShieldAlert : status === "pending" ? Hourglass : status === "approved" ? ShieldCheck : ShieldAlert;

  return (
    <Panel icon={Icon} tone={tone} title={a.approvalTitle} subtitle={status !== "approved" ? a.hiddenUntilApproved : undefined}>
      <div className="space-y-4">
        {status === "draft" && <p className="text-sm text-slate-600 dark:text-slate-300">{a.approvalDraft}</p>}
        {status === "pending" && (
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-200">{a.approvalPending}</p>
        )}
        {status === "rejected" && (
          <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-200">
            <p className="font-semibold">{a.approvalRejected}</p>
            <p className="mt-1 whitespace-pre-line">{approval.approvalNote}</p>
          </div>
        )}

        {approval.documents.length === 0 ? (
          <p className="text-sm text-slate-500">{a.noDocs}</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200 dark:divide-slate-800 dark:ring-slate-700">
            {approval.documents.map((d) => (
              <li key={d._id} className="flex items-center gap-3 px-3 py-2 text-sm">
                <FileText className="h-4 w-4 shrink-0 text-teal-600" />
                <span className="flex-1 font-medium text-slate-800 dark:text-slate-100">{a.kinds[d.kind]}</span>
                <span className="text-xs text-slate-500">{i.date(d.uploadedAt)}</span>
                <button
                  type="button"
                  className="text-xs font-medium text-teal-700 hover:underline"
                  onClick={() => openPrivateFile(`/api/providers/${providerId}/documents/${d._id}`).catch(() => setError(t.ui.connectionError))}
                >
                  {a.view}
                </button>
                {!locked && (
                  <button
                    type="button"
                    aria-label={a.remove}
                    disabled={busy}
                    className="text-slate-400 hover:text-rose-600"
                    onClick={() => run(() => apiFetch<Approval>(`/api/providers/me/documents/${d._id}`, { method: "DELETE" }))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        {!locked && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <label className="space-y-1 sm:w-56">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{a.docKind}</span>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as DocumentKind)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {KINDS.map((k) => (
                  <option key={k} value={k}>
                    {a.kinds[k]}
                  </option>
                ))}
              </select>
            </label>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              className="hidden"
              onChange={(e) => upload(e.target.files?.[0])}
            />
            <RowButton variant="outline" disabled={busy} onClick={() => fileRef.current?.click()}>
              <Upload className="h-4 w-4" /> {busy ? a.uploading : a.chooseFile}
            </RowButton>
            <RowButton
              disabled={busy || !approval.documents.some((d) => d.kind === "national_id")}
              onClick={() => run(() => apiFetch<Approval>("/api/providers/me/submit", { method: "POST" }))}
            >
              <CheckCircle2 className="h-4 w-4" /> {a.sendForReview}
            </RowButton>
          </div>
        )}
        {!locked && <p className="text-xs text-slate-500">{a.fileHint}</p>}
        {error && <p className="text-sm text-rose-600">{error}</p>}
      </div>
    </Panel>
  );
}
