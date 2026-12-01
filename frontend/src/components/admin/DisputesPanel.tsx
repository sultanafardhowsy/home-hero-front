"use client";

import { useCallback, useEffect, useState } from "react";
import { Gavel } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useI18n } from "@/lib/i18n";
import { useMoney } from "@/lib/money";
import { ApiError, apiFetch, Dispute } from "@/lib/api";
import { EmptyState, Notice, Panel, RowButton } from "@/components/dashboard/ui";

interface AdminDispute extends Omit<Dispute, "booking"> {
  customer: { name: string; email: string; phone?: string };
  provider: { businessName: string; user?: { name: string; email: string; phone?: string } };
  booking: { _id: string; snapshot?: { title?: string }; price: number; date: string; time: string; address: string; paymentStatus?: string };
}

/** Admin: open disputes, with both sides' accounts and a way to settle them. */
export default function DisputesPanel() {
  const { t } = useLanguage();
  const i = useI18n();
  const { money } = useMoney();
  const a = t.adm;
  const [status, setStatus] = useState<"open" | "resolved">("open");
  const [data, setData] = useState<{ key: string; list: AdminDispute[] } | null>(null);
  const [form, setForm] = useState<Record<string, { outcome: "release" | "refund"; percent: string; note: string }>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const load = useCallback(() => {
    apiFetch<AdminDispute[]>(`/api/admin/disputes?status=${status}`)
      .then((list) => setData({ key: status, list }))
      .catch((e) => setNotice({ kind: "error", text: (e as ApiError).message }));
  }, [status]);
  useEffect(load, [load]);

  const f = (id: string) => form[id] || { outcome: "release" as const, percent: "100", note: "" };
  const setF = (id: string, patch: Partial<ReturnType<typeof f>>) => setForm({ ...form, [id]: { ...f(id), ...patch } });

  const resolve = async (d: AdminDispute) => {
    const v = f(d._id);
    setBusy(d._id);
    try {
      const res = await apiFetch<{ refundError?: string }>(`/api/admin/disputes/${d._id}/resolve`, {
        method: "PATCH",
        body: { outcome: v.outcome, refundPercent: Number(v.percent), note: v.note },
      });
      setNotice(res.refundError ? { kind: "error", text: res.refundError } : { kind: "success", text: a.saved });
      load();
    } catch (e) {
      setNotice({ kind: "error", text: (e as ApiError).message });
    } finally {
      setBusy(null);
    }
  };

  const list = data?.key === status ? data.list : null;
  const field = "w-full rounded-lg border border-slate-200 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900";

  return (
    <Panel
      icon={Gavel}
      tone="amber"
      title={status === "open" ? a.openDisputes : a.resolvedDisputes}
      subtitle={list ? i.num(list.length) : undefined}
      action={
        <select
          aria-label={a.openDisputes}
          value={status}
          onChange={(e) => setStatus(e.target.value as "open" | "resolved")}
          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="open">{a.openDisputes}</option>
          <option value="resolved">{a.resolvedDisputes}</option>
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
        <EmptyState icon={Gavel} title={a.noDisputes} />
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {list.map((d) => {
            const v = f(d._id);
            return (
              <li key={d._id} className="space-y-3 p-5 text-sm">
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{d.booking?.snapshot?.title || "—"}</p>
                    <p className="text-xs text-slate-500">
                      {i.date(d.booking?.date)} {i.num(d.booking?.time || "")} · {d.booking?.address}
                    </p>
                  </div>
                  <p className="text-right font-bold text-slate-900 dark:text-white">
                    {money(d.booking?.price || 0)}
                    <span className="block text-xs font-normal text-slate-500">{d.booking?.paymentStatus === "paid" ? a.paid : d.booking?.paymentStatus}</span>
                  </p>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-lg bg-orange-50 p-3 ring-1 ring-orange-200 dark:bg-orange-500/5">
                    <p className="text-xs font-semibold text-slate-500">
                      {a.customerSaid} · {d.customer?.name} ({d.customer?.email}{d.customer?.phone ? `, ${d.customer.phone}` : ""})
                    </p>
                    <p className="font-medium text-orange-800 dark:text-orange-200">{a.reasons[d.reason]}</p>
                    <p className="whitespace-pre-line text-slate-700 dark:text-slate-200">{d.description}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200 dark:bg-slate-800/60">
                    <p className="text-xs font-semibold text-slate-500">
                      {a.providerSaid} · {d.provider?.businessName} ({d.provider?.user?.email}{d.provider?.user?.phone ? `, ${d.provider.user.phone}` : ""})
                    </p>
                    <p className="whitespace-pre-line text-slate-700 dark:text-slate-200">{d.providerResponse || a.noResponseYet}</p>
                  </div>
                </div>
                {d.status === "resolved" ? (
                  <p className="rounded-lg bg-emerald-50 p-3 text-emerald-800 ring-1 ring-emerald-200">
                    <span className="font-semibold">
                      {d.outcome === "release" ? a.outcomeRelease : a.outcomeRefund.replace("{percent}", i.num(d.refundPercent ?? 0))}
                    </span>
                    {d.adminNote ? ` — ${d.adminNote}` : ""}
                  </p>
                ) : (
                  <div className="space-y-2 rounded-lg p-3 ring-1 ring-slate-200 dark:ring-slate-700">
                    <div className="flex flex-wrap items-center gap-4">
                      <label className="flex items-center gap-2">
                        <input type="radio" name={`o-${d._id}`} checked={v.outcome === "release"} onChange={() => setF(d._id, { outcome: "release" })} className="accent-teal-600" />
                        {a.releasePay}
                      </label>
                      <label className="flex items-center gap-2">
                        <input type="radio" name={`o-${d._id}`} checked={v.outcome === "refund"} onChange={() => setF(d._id, { outcome: "refund" })} className="accent-teal-600" />
                        {a.refundCustomer}
                      </label>
                      {v.outcome === "refund" && (
                        <label className="flex items-center gap-2">
                          {a.refundPercent}
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={v.percent}
                            onChange={(e) => setF(d._id, { percent: e.target.value })}
                            className="w-20 rounded-lg border border-slate-200 p-1.5 dark:border-slate-700 dark:bg-slate-900"
                          />
                        </label>
                      )}
                    </div>
                    <textarea aria-label={a.adminNote} rows={2} value={v.note} onChange={(e) => setF(d._id, { note: e.target.value })} placeholder={a.adminNote} className={field} />
                    <RowButton disabled={busy !== null || !v.note.trim()} onClick={() => resolve(d)}>
                      {busy === d._id ? t.common.processing : a.resolve}
                    </RowButton>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
