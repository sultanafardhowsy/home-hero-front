"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Gavel } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { ApiError, apiFetch, Dispute, DisputeReason } from "@/lib/api";
import { RowButton } from "@/components/dashboard/ui";

const REASONS: DisputeReason[] = ["not_done", "poor_quality", "no_show", "damage", "overcharged", "other"];
const fieldCls =
  "w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100";

/** Customer form to report a problem with a booking. */
export function ReportProblemForm({ bookingId, onDone, onCancel }: { bookingId: string; onDone: () => void; onCancel: () => void }) {
  const { t } = useLanguage();
  const a = t.adm;
  const [reason, setReason] = useState<DisputeReason>("not_done");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setSaving(true);
    setError(null);
    try {
      await apiFetch(`/api/bookings/${bookingId}/dispute`, { method: "POST", body: { reason, description } });
      onDone();
    } catch (e) {
      setError((e as ApiError).message);
      setSaving(false);
    }
  };

  return (
    <div className="mt-4 space-y-3 rounded-xl bg-orange-50/60 p-4 ring-1 ring-orange-200 dark:bg-orange-500/5 dark:ring-orange-500/30">
      <p className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
        <AlertTriangle className="h-4 w-4 text-orange-600" /> {a.reportTitle}
      </p>
      <select aria-label={a.reportTitle} value={reason} onChange={(e) => setReason(e.target.value as DisputeReason)} className={fieldCls}>
        {REASONS.map((r) => (
          <option key={r} value={r}>
            {a.reasons[r]}
          </option>
        ))}
      </select>
      <textarea
        aria-label={a.describe}
        rows={3}
        maxLength={2000}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder={a.describePlaceholder}
        className={fieldCls}
      />
      {error && <p className="text-sm text-rose-600">{error}</p>}
      <div className="flex gap-2">
        <RowButton variant="danger" disabled={saving || description.trim().length < 10} onClick={submit}>
          {saving ? t.common.processing : a.sendReport}
        </RowButton>
        <RowButton variant="ghost" onClick={onCancel}>
          {t.servicesExtra.cancel}
        </RowButton>
      </div>
    </div>
  );
}

/** The report on a disputed booking, the provider's response, and the decision. */
export function DisputeDetails({ bookingId, viewer }: { bookingId: string; viewer: "customer" | "provider" }) {
  const { t } = useLanguage();
  const a = t.adm;
  const [dispute, setDispute] = useState<Dispute | null>(null);
  const [response, setResponse] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Dispute>(`/api/bookings/${bookingId}/dispute`).then(setDispute).catch(() => undefined);
  }, [bookingId]);

  if (!dispute) return null;

  const respond = async () => {
    setSaving(true);
    setError(null);
    try {
      setDispute(await apiFetch<Dispute>(`/api/bookings/${bookingId}/dispute/response`, { method: "PATCH", body: { response } }));
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-4 space-y-3 rounded-xl bg-orange-50/60 p-4 text-sm ring-1 ring-orange-200 dark:bg-orange-500/5 dark:ring-orange-500/30">
      <p className="flex items-center gap-2 font-semibold text-orange-800 dark:text-orange-200">
        <Gavel className="h-4 w-4" /> {dispute.status === "open" ? a.underReview : a.decision}
      </p>
      <div>
        <p className="text-xs font-semibold text-slate-500">{a.customerSaid} · {a.reasons[dispute.reason]}</p>
        <p className="whitespace-pre-line text-slate-700 dark:text-slate-200">{dispute.description}</p>
      </div>
      {dispute.providerResponse ? (
        <div>
          <p className="text-xs font-semibold text-slate-500">{a.providerSaid}</p>
          <p className="whitespace-pre-line text-slate-700 dark:text-slate-200">{dispute.providerResponse}</p>
        </div>
      ) : viewer === "provider" && dispute.status === "open" ? (
        <div className="space-y-2">
          <textarea
            aria-label={a.yourResponse}
            rows={3}
            maxLength={2000}
            value={response}
            onChange={(e) => setResponse(e.target.value)}
            placeholder={a.respondPlaceholder}
            className={fieldCls}
          />
          {error && <p className="text-rose-600">{error}</p>}
          <RowButton disabled={saving || response.trim().length < 5} onClick={respond}>
            {saving ? t.common.processing : a.sendResponse}
          </RowButton>
        </div>
      ) : (
        dispute.status === "open" && <p className="text-xs text-slate-500">{a.noResponseYet}</p>
      )}
      {dispute.status === "resolved" && (
        <div className="rounded-lg bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
          <p className="font-semibold text-slate-900 dark:text-white">
            {dispute.outcome === "release" ? a.outcomeRelease : a.outcomeRefund.replace("{percent}", String(dispute.refundPercent ?? 0))}
          </p>
          {dispute.adminNote && <p className="mt-1 whitespace-pre-line text-slate-600 dark:text-slate-300">{dispute.adminNote}</p>}
        </div>
      )}
    </div>
  );
}
