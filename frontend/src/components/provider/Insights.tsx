"use client";

import { useEffect, useState } from "react";
import { TrendingUp } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useI18n } from "@/lib/i18n";
import { useMoney } from "@/lib/money";
import { apiFetch } from "@/lib/api";
import { Panel } from "@/components/dashboard/ui";

interface InsightsData {
  months: { month: string; requests: number; completed: number; earnings: number; rating: number | null }[];
  totals: { requests: number; completed: number; earnings: number; acceptanceRate: number | null; cancelledByCustomer: number; rating: number; reviewCount: number };
  topServices: { title: string; bookings: number; completed: number }[];
}

/** Provider dashboard: the last six months at a glance. */
export default function Insights() {
  const { t } = useLanguage();
  const i = useI18n();
  const { money: fmt } = useMoney();
  // $22.50 rather than $22.5
  const money = (n: number) => fmt(n, { cents: n % 1 !== 0 });
  const e = t.ext;
  const [data, setData] = useState<InsightsData | null>(null);

  useEffect(() => {
    apiFetch<InsightsData>("/api/providers/me/insights?months=6").then(setData).catch(() => undefined);
  }, []);

  if (!data) return null;
  const maxEarn = Math.max(1, ...data.months.map((m) => m.earnings));
  const monthLabel = (key: string) => i.date(`${key}-01T00:00:00Z`, { month: "short" });
  const stat = (label: string, value: string) => (
    <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100 dark:bg-slate-800/60 dark:ring-slate-700">
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">{value}</p>
    </div>
  );

  return (
    <Panel icon={TrendingUp} tone="emerald" title={e.insights} subtitle={e.lastSixMonths}>
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stat(e.earned, money(data.totals.earnings))}
          {stat(e.jobsDone, i.num(data.totals.completed))}
          {stat(e.requests, i.num(data.totals.requests))}
          {stat(e.acceptance, data.totals.acceptanceRate == null ? "—" : `${i.num(data.totals.acceptanceRate)}%`)}
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">{e.earningsByMonth}</p>
          <div className="flex h-40 items-end gap-2" role="img" aria-label={e.earningsByMonth}>
            {data.months.map((m) => (
              <div key={m.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[10px] font-medium text-slate-500">{m.earnings ? money(m.earnings) : ""}</span>
                <div
                  className="w-full rounded-t-md bg-gradient-to-t from-teal-600 to-emerald-400"
                  style={{ height: `${Math.max(2, (m.earnings / maxEarn) * 100)}%`, opacity: m.earnings ? 1 : 0.25 }}
                  title={`${monthLabel(m.month)}: ${money(m.earnings)} · ${i.num(m.completed)} ${e.jobsDone}`}
                />
                <span className="text-xs text-slate-500">{monthLabel(m.month)}</span>
              </div>
            ))}
          </div>
        </div>

        {data.topServices.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">{e.topServices}</p>
            <ul className="space-y-2">
              {data.topServices.map((s) => (
                <li key={s.title} className="flex items-center gap-3 text-sm">
                  <span className="flex-1 truncate text-slate-700 dark:text-slate-200">{s.title}</span>
                  <span className="text-slate-500">
                    {e.bookingsCount.replace("{n}", i.num(s.bookings))} · {e.completedCount.replace("{n}", i.num(s.completed))}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Panel>
  );
}
