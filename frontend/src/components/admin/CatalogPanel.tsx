"use client";

import { useEffect, useState } from "react";
import { Crown, LayoutGrid } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useI18n } from "@/lib/i18n";
import { ApiError, apiFetch, Category } from "@/lib/api";
import { Notice, Panel, RowButton } from "@/components/dashboard/ui";

interface AdminCategory extends Category { isActive: boolean; sortOrder?: number }
interface AdminPlan {
  key: string;
  name: string;
  nameBn?: string;
  priceMonthly: number;
  serviceLimit: number | null;
  stripePriceId?: string | null;
  isActive: boolean;
}

const cell = "w-full min-w-0 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900";

/** Admin: edit categories and plans. */
export default function CatalogPanel() {
  const { t } = useLanguage();
  const i = useI18n();
  const a = t.adm;
  const [cats, setCats] = useState<AdminCategory[]>([]);
  const [plans, setPlans] = useState<AdminPlan[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    apiFetch<AdminCategory[]>("/api/admin/categories").then(setCats).catch((e) => setNotice({ kind: "error", text: (e as ApiError).message }));
    apiFetch<AdminPlan[]>("/api/admin/plans").then(setPlans).catch((e) => setNotice({ kind: "error", text: (e as ApiError).message }));
  }, []);

  const setCat = (id: string, patch: Partial<AdminCategory>) => setCats(cats.map((c) => (c._id === id ? { ...c, ...patch } : c)));
  const setPlan = (key: string, patch: Partial<AdminPlan>) => setPlans(plans.map((p) => (p.key === key ? { ...p, ...patch } : p)));

  const save = async (id: string, fn: () => Promise<string | null>) => {
    setBusy(id);
    try {
      const extra = await fn();
      setNotice({ kind: "success", text: extra ? `${a.saved} ${extra}` : a.saved });
    } catch (e) {
      setNotice({ kind: "error", text: (e as ApiError).message });
    } finally {
      setBusy(null);
    }
  };

  const saveCat = (c: AdminCategory) =>
    save(c._id, async () => {
      await apiFetch(`/api/categories/${c._id}`, {
        method: "PATCH",
        body: { name: c.name, nameBn: c.nameBn || "", icon: c.icon || "", isActive: c.isActive, sortOrder: Number(c.sortOrder) || 0 },
      });
      return null;
    });

  const savePlan = (p: AdminPlan) =>
    save(p.key, async () => {
      const res = await apiFetch<AdminPlan & { providersAdjusted: number }>(`/api/admin/plans/${p.key}`, {
        method: "PATCH",
        body: {
          name: p.name,
          nameBn: p.nameBn || "",
          priceMonthly: Number(p.priceMonthly),
          serviceLimit: p.serviceLimit,
          stripePriceId: p.stripePriceId || "",
          isActive: p.isActive,
        },
      });
      setPlan(p.key, res);
      return res.providersAdjusted ? a.providersAdjusted.replace("{n}", i.num(res.providersAdjusted)) : null;
    });

  return (
    <div className="space-y-6">
      {notice && <Notice kind={notice.kind} text={notice.text} onClose={() => setNotice(null)} />}

      <Panel icon={Crown} tone="amber" title={a.plans} bodyClassName="p-0">
        <p className="px-5 pt-4 text-xs text-slate-500">{a.planLimitNote}</p>
        <div className="overflow-x-auto p-3">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500">
                <th className="p-2">{a.key}</th>
                <th className="p-2">{a.nameEn}</th>
                <th className="p-2">{a.nameBn}</th>
                <th className="p-2">{a.price}</th>
                <th className="p-2">{a.limit}</th>
                <th className="p-2">{a.stripePrice}</th>
                <th className="p-2">{a.active}</th>
                <th className="p-2" />
              </tr>
            </thead>
            <tbody>
              {plans.map((p) => (
                <tr key={p.key} className="align-middle">
                  <td className="p-2 font-mono text-xs">{p.key}</td>
                  <td className="p-2"><input aria-label={a.nameEn} className={cell} value={p.name} onChange={(e) => setPlan(p.key, { name: e.target.value })} /></td>
                  <td className="p-2"><input aria-label={a.nameBn} className={cell} value={p.nameBn || ""} onChange={(e) => setPlan(p.key, { nameBn: e.target.value })} /></td>
                  <td className="p-2 w-24">
                    <input aria-label={a.price} type="number" min={0} step="0.01" className={cell} disabled={p.key === "free"} value={p.priceMonthly} onChange={(e) => setPlan(p.key, { priceMonthly: Number(e.target.value) })} />
                  </td>
                  <td className="p-2 w-32">
                    <div className="flex items-center gap-1">
                      <input
                        aria-label={a.limit}
                        type="number"
                        min={1}
                        className={cell}
                        disabled={p.serviceLimit === null}
                        value={p.serviceLimit ?? ""}
                        onChange={(e) => setPlan(p.key, { serviceLimit: Number(e.target.value) })}
                      />
                      <label className="flex items-center gap-1 whitespace-nowrap text-xs" title={a.unlimited}>
                        <input type="checkbox" className="accent-teal-600" checked={p.serviceLimit === null} onChange={(e) => setPlan(p.key, { serviceLimit: e.target.checked ? null : 1 })} />∞
                      </label>
                    </div>
                  </td>
                  <td className="p-2">
                    <input aria-label={a.stripePrice} className={`${cell} font-mono text-xs`} disabled={p.key === "free"} value={p.stripePriceId || ""} onChange={(e) => setPlan(p.key, { stripePriceId: e.target.value })} />
                  </td>
                  <td className="p-2 text-center">
                    <input aria-label={a.active} type="checkbox" className="accent-teal-600" disabled={p.key === "free"} checked={p.isActive} onChange={(e) => setPlan(p.key, { isActive: e.target.checked })} />
                  </td>
                  <td className="p-2"><RowButton disabled={busy !== null} onClick={() => savePlan(p)}>{a.save}</RowButton></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel icon={LayoutGrid} title={a.categories} subtitle={i.num(cats.length)} bodyClassName="p-0">
        <div className="overflow-x-auto p-3">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500">
                <th className="p-2">{a.icon}</th>
                <th className="p-2">{a.key}</th>
                <th className="p-2">{a.nameEn}</th>
                <th className="p-2">{a.nameBn}</th>
                <th className="p-2">{a.order}</th>
                <th className="p-2">{a.active}</th>
                <th className="p-2" />
              </tr>
            </thead>
            <tbody>
              {cats.map((c) => (
                <tr key={c._id} className={c.isActive ? "" : "opacity-60"}>
                  <td className="p-2 w-16"><input aria-label={a.icon} className={`${cell} text-center`} value={c.icon || ""} onChange={(e) => setCat(c._id, { icon: e.target.value })} /></td>
                  <td className="p-2 font-mono text-xs">{c.key}</td>
                  <td className="p-2"><input aria-label={a.nameEn} className={cell} value={c.name} onChange={(e) => setCat(c._id, { name: e.target.value })} /></td>
                  <td className="p-2"><input aria-label={a.nameBn} className={cell} value={c.nameBn || ""} onChange={(e) => setCat(c._id, { nameBn: e.target.value })} /></td>
                  <td className="p-2 w-20"><input aria-label={a.order} type="number" className={cell} value={c.sortOrder ?? 0} onChange={(e) => setCat(c._id, { sortOrder: Number(e.target.value) })} /></td>
                  <td className="p-2 text-center">
                    <input aria-label={a.active} type="checkbox" className="accent-teal-600" checked={c.isActive} onChange={(e) => setCat(c._id, { isActive: e.target.checked })} />
                  </td>
                  <td className="p-2"><RowButton disabled={busy !== null} onClick={() => saveCat(c)}>{a.save}</RowButton></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
