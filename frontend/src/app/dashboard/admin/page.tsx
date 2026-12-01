"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import ApprovalsPanel from "@/components/admin/ApprovalsPanel";
import DisputesPanel from "@/components/admin/DisputesPanel";
import CatalogPanel from "@/components/admin/CatalogPanel";
import SettingsPanel from "@/components/admin/SettingsPanel";
import AuditPanel from "@/components/admin/AuditPanel";
import {
  BarChart3, Briefcase, CalendarCheck, Crown, DollarSign, Percent, RefreshCw, Repeat, TrendingUp, Users,
  Wallet, XCircle, ClipboardList, ShieldCheck,
} from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useMoney } from "@/lib/money";
import { ApiError, apiFetch, BookingStatus } from "@/lib/api";
import AdminTools from "@/components/AdminTools";
import { useI18n } from "@/lib/i18n";
import {
  BannerBadge, BannerButton, DashboardLoading, DashboardShell, EmptyState, HeroBanner, Notice, Panel, StatCard,
  StatusPill,
} from "@/components/dashboard/ui";

interface AdminStats {
  totalUsers: number;
  totalProviders: number;
  activeBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  totalRevenue: number;
  proProviders: number;
  commissionRevenue: number;
  subscriptionRevenue: number;
  grossBookingValue: number;
  recentBookings: {
    _id: string;
    customer: { name: string; email: string } | null;
    service?: { name: string } | null;
    snapshot?: { title?: string };
    status: BookingStatus;
    price?: number;
    date: string;
    createdAt: string;
  }[];
}


/** Horizontal stacked bar with a legend; segments are sized by share of the total. */
function SplitBar({ parts }: { parts: { label: string; value: number; color: string; display: string }[] }) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  return (
    <div className="space-y-3">
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        {total > 0 &&
          parts.map((p) =>
            p.value > 0 ? (
              <div
                key={p.label}
                className={`${p.color} h-full transition-all`}
                style={{ width: `${(p.value / total) * 100}%` }}
                title={`${p.label}: ${p.display}`}
              />
            ) : null
          )}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {parts.map((p) => (
          <div key={p.label} className="flex items-center gap-2 text-sm">
            <span className={`h-2.5 w-2.5 rounded-full ${p.color}`} />
            <span className="text-slate-500 dark:text-slate-400">{p.label}</span>
            <span className="font-semibold text-slate-900 dark:text-white">{p.display}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const TABS = ["overview", "approvals", "disputes", "catalog", "settings", "audit"] as const;
type Tab = (typeof TABS)[number];

function AdminContent() {
  const { t } = useLanguage();
  const router = useRouter();
  const params = useSearchParams();
  const requested = params.get("tab") as Tab | null;
  const tab: Tab = requested && (TABS as readonly string[]).includes(requested) ? requested : "overview";
  const openTab = (next: Tab) => router.replace(next === "overview" ? "/dashboard/admin" : `/dashboard/admin?tab=${next}`, { scroll: false });
  const { money: fmt } = useMoney();
  const i = useI18n();
  const money = (n: number) => fmt(n, { cents: true });
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStats(await apiFetch<AdminStats>("/api/admin/stats"));
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  if (loading && !stats) return <DashboardLoading label={t.common.loading} />;

  return (
    <DashboardShell>
      <HeroBanner
        initials="HH"
        eyebrow={t.ui.admin}
        title={t.adminDash.title}
        subtitle={t.adminDash.subtitle}
        badges={
          stats ? (
            <>
              <BannerBadge>
                <DollarSign className="h-3.5 w-3.5" /> {money(stats.totalRevenue)}
              </BannerBadge>
              <BannerBadge>
                <Users className="h-3.5 w-3.5" /> {stats.totalUsers.toLocaleString(i.bn ? "bn-BD" : undefined)}
              </BannerBadge>
            </>
          ) : undefined
        }
        actions={
          <BannerButton onClick={fetchStats} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> {t.common.refresh}
          </BannerButton>
        }
      />

      {error && <Notice kind="error" text={`${error}. ${t.adminDash.adminOnly}`} />}

      <nav aria-label="Admin sections" className="flex gap-1 overflow-x-auto rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        {TABS.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => openTab(k)}
            aria-current={tab === k ? "page" : undefined}
            className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              tab === k ? "bg-teal-600 text-white shadow" : "text-slate-600 hover:bg-teal-50 hover:text-teal-800 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            {t.adm.tabs[k]}
          </button>
        ))}
      </nav>

      {tab === "approvals" && <ApprovalsPanel />}
      {tab === "disputes" && <DisputesPanel />}
      {tab === "catalog" && <CatalogPanel />}
      {tab === "settings" && <SettingsPanel />}
      {tab === "audit" && <AuditPanel />}

      {tab === "overview" && stats && (
        <>
          {/* Money */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatCard icon={DollarSign} tone="teal" label={t.adminDash.totalRevenue} value={money(stats.totalRevenue)} />
            <StatCard icon={Percent} tone="emerald" label={t.flow.commission} value={money(stats.commissionRevenue)} />
            <StatCard icon={Repeat} tone="sky" label={t.flow.subscriptions} value={money(stats.subscriptionRevenue)} />
            <StatCard icon={Wallet} tone="slate" label={t.flow.bookingVolume} value={money(stats.grossBookingValue)} />
          </div>

          {/* People and bookings */}
          <div className="grid gap-4 grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
            <StatCard icon={Users} tone="blue" label={t.adminDash.totalUsers} value={stats.totalUsers.toLocaleString(i.bn ? "bn-BD" : undefined)} />
            <StatCard icon={Briefcase} tone="violet" label={t.adminDash.totalProviders} value={stats.totalProviders.toLocaleString(i.bn ? "bn-BD" : undefined)} />
            <StatCard icon={Crown} tone="amber" label={t.flow.proProviders} value={(stats.proProviders || 0).toLocaleString(i.bn ? "bn-BD" : undefined)} />
            <StatCard icon={CalendarCheck} tone="blue" label={t.adminDash.activeBookings} value={stats.activeBookings.toLocaleString(i.bn ? "bn-BD" : undefined)} />
            <StatCard icon={TrendingUp} tone="emerald" label={t.adminDash.completedBookings} value={stats.completedBookings.toLocaleString(i.bn ? "bn-BD" : undefined)} />
            <StatCard icon={XCircle} tone="rose" label={t.adminDash.cancelledBookings} value={stats.cancelledBookings.toLocaleString(i.bn ? "bn-BD" : undefined)} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel icon={BarChart3} title={t.flow.revenueMix} subtitle={money(stats.totalRevenue)}>
              <SplitBar
                parts={[
                  { label: t.flow.commission, value: stats.commissionRevenue, display: money(stats.commissionRevenue), color: "bg-emerald-500" },
                  { label: t.flow.subscriptions, value: stats.subscriptionRevenue, display: money(stats.subscriptionRevenue), color: "bg-teal-500" },
                ]}
              />
            </Panel>
            <Panel
              icon={ShieldCheck}
              tone="violet"
              title={t.flow.bookingsOverview}
              subtitle={`${(stats.activeBookings + stats.completedBookings + stats.cancelledBookings).toLocaleString(i.bn ? "bn-BD" : undefined)}`}
            >
              <SplitBar
                parts={[
                  { label: t.adminDash.activeBookings, value: stats.activeBookings, display: i.num(stats.activeBookings), color: "bg-teal-500" },
                  { label: t.adminDash.completedBookings, value: stats.completedBookings, display: i.num(stats.completedBookings), color: "bg-emerald-500" },
                  { label: t.adminDash.cancelledBookings, value: stats.cancelledBookings, display: i.num(stats.cancelledBookings), color: "bg-rose-500" },
                ]}
              />
            </Panel>
          </div>

          <Panel icon={ClipboardList} title={t.adminDash.recentBookings} bodyClassName="p-0">
            {stats.recentBookings.length === 0 ? (
              <EmptyState icon={ClipboardList} title={t.adminDash.noBookings} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                      <th className="px-5 py-3 font-semibold">{t.adminDash.customer}</th>
                      <th className="px-5 py-3 font-semibold">{t.adminDash.service}</th>
                      <th className="px-5 py-3 font-semibold">{t.adminDash.date}</th>
                      <th className="px-5 py-3 font-semibold">{t.adminDash.price}</th>
                      <th className="px-5 py-3 font-semibold">{t.adminDash.status}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {stats.recentBookings.map((booking) => (
                      <tr key={booking._id} className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-5 py-3">
                          <div className="font-medium text-slate-900 dark:text-white">{booking.customer?.name ?? "—"}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">{booking.customer?.email ?? ""}</div>
                        </td>
                        <td className="px-5 py-3 text-slate-700 dark:text-slate-300">{booking.snapshot?.title || i.serviceName(booking.service?.name) || "—"}</td>
                        <td className="px-5 py-3 text-slate-700 dark:text-slate-300">{i.date(booking.date)}</td>
                        <td className="px-5 py-3 font-semibold text-slate-900 dark:text-white">
                          {booking.price != null ? money(booking.price) : "—"}
                        </td>
                        <td className="px-5 py-3">
                          <StatusPill status={booking.status} label={t.flow.status[booking.status]} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <AdminTools />
        </>
      )}
    </DashboardShell>
  );
}

export default function AdminDashboard() {
  const { t } = useLanguage();
  return (
    <Suspense fallback={<DashboardLoading label={t.common.loading} />}>
      <AdminContent />
    </Suspense>
  );
}
