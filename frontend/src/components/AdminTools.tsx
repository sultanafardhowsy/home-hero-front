"use client";

import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, Banknote, Crown, Search, UserCog, Users } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useMoney } from "@/lib/money";
import { useI18n } from "@/lib/i18n";
import { EmptyState, Notice, Panel, RowButton, initialsOf } from "@/components/dashboard/ui";
import Link from "next/link";
import { ApiError, apiFetch, ApprovalStatus } from "@/lib/api";

interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: "customer" | "provider" | "admin";
  suspended?: boolean;
  createdAt: string;
  provider: {
    _id: string;
    businessName: string;
    plan: string;
    verified?: boolean;
    approvalStatus?: ApprovalStatus;
    payoutsEnabled?: boolean;
    rating?: number;
    reviewCount?: number;
  } | null;
}

interface PendingPayout {
  _id: string;
  providerAmount: number;
  amount: number;
  createdAt: string;
  provider?: { businessName: string; user?: { name: string; email: string } };
}

/** Admin panels: user moderation (suspend / verify) and manual provider payouts. */
export default function AdminTools() {
  const { t } = useLanguage();
  const { money } = useMoney();
  const i = useI18n();
  const roleName = { customer: t.ui.customers, provider: t.ui.providers, admin: t.ui.admins };
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [payouts, setPayouts] = useState<{ payments: PendingPayout[]; total: number }>({ payments: [], total: 0 });
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (role) params.set("role", role);
    try {
      setUsers(await apiFetch<AdminUser[]>(`/api/admin/users?${params}`));
    } catch (e) {
      setError((e as ApiError).message);
    }
  }, [query, role]);

  const loadPayouts = useCallback(async () => {
    try {
      setPayouts(await apiFetch("/api/admin/payouts"));
    } catch (e) {
      setError((e as ApiError).message);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(loadUsers, 300); // debounce typing
    return () => clearTimeout(timer);
  }, [loadUsers]);

  useEffect(() => {
    loadPayouts();
  }, [loadPayouts]);

  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setBusy(null);
    }
  };

  const toggleSuspend = (u: AdminUser) =>
    run(`s-${u._id}`, async () => {
      await apiFetch(`/api/admin/users/${u._id}`, { method: "PATCH", body: { suspended: !u.suspended } });
      await loadUsers();
    });

  const toggleVerify = (u: AdminUser) =>
    run(`v-${u._id}`, async () => {
      await apiFetch(`/api/admin/providers/${u.provider!._id}`, { method: "PATCH", body: { verified: !u.provider!.verified } });
      await loadUsers();
    });

  const markPaid = (p: PendingPayout) => {
    const reference = window.prompt(t.flow.payoutReferencePrompt) ?? undefined;
    if (reference === undefined) return; // cancelled
    run(`p-${p._id}`, async () => {
      await apiFetch(`/api/admin/payments/${p._id}/payout`, { method: "PATCH", body: { reference } });
      await loadPayouts();
    });
  };

  const roleStyle: Record<AdminUser["role"], string> = {
    customer: "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
    provider: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30",
    admin: "bg-teal-50 text-teal-700 ring-teal-200 dark:bg-teal-500/10 dark:text-teal-300 dark:ring-teal-500/30",
  };
  const field =
    "h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100";

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {error && (
        <div className="lg:col-span-3">
          <Notice kind="error" text={error} onClose={() => setError(null)} />
        </div>
      )}

      <Panel icon={UserCog} tone="blue" title={t.flow.usersTitle} subtitle={i.num(users.length)} className="lg:col-span-2" bodyClassName="p-0">
        <div className="flex flex-col gap-2 border-b border-slate-100 p-4 sm:flex-row dark:border-slate-800">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input placeholder={t.flow.searchUsers} value={query} onChange={(e) => setQuery(e.target.value)} className={`${field} w-full pl-9`} />
          </div>
          <select value={role} onChange={(e) => setRole(e.target.value)} className={field} aria-label={t.ui.role}>
            <option value="">{t.ui.all}</option>
            <option value="customer">{t.ui.customers}</option>
            <option value="provider">{t.ui.providers}</option>
            <option value="admin">{t.ui.admins}</option>
          </select>
        </div>
        {users.length === 0 ? (
          <EmptyState icon={Users} title={t.ui.noUsers} />
        ) : (
          <ul className="max-h-[28rem] divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
            {users.map((u) => (
              <li
                key={u._id}
                className={`flex flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center ${u.suspended ? "bg-rose-50/60 dark:bg-rose-500/5" : "hover:bg-slate-50/70 dark:hover:bg-slate-800/40"}`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-emerald-600 text-sm font-bold text-white">
                    {initialsOf(u.provider?.businessName || u.name)}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-medium text-slate-900 dark:text-white">{u.provider?.businessName || u.name}</div>
                    <div className="truncate text-xs text-slate-500 dark:text-slate-400">{u.email}</div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 capitalize ${roleStyle[u.role]}`}>{i.bn ? roleName[u.role] : u.role}</span>
                  {u.provider?.plan && u.provider.plan !== "free" && (
                    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ring-1 bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30">
                      <Crown className="h-3 w-3" /> {u.provider.plan}
                    </span>
                  )}
                  {u.provider && u.provider.approvalStatus && u.provider.approvalStatus !== "approved" && (
                    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 bg-orange-50 text-orange-700 ring-orange-200 dark:bg-orange-500/10 dark:text-orange-300 dark:ring-orange-500/30">
                      {u.provider.approvalStatus === "pending" ? t.adm.awaitingReview : t.adm.notApproved}
                    </span>
                  )}
                  {u.provider?.verified && (
                    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 bg-teal-50 text-teal-700 ring-teal-200 dark:bg-teal-500/10 dark:text-teal-300 dark:ring-teal-500/30">
                      <BadgeCheck className="h-3 w-3" /> {t.flow.verified}
                    </span>
                  )}
                  {u.suspended && (
                    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30">
                      {t.flow.suspended}
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  {/* Approval comes first (Approvals tab); the badge can only be changed after it. */}
                  {u.provider && u.provider.approvalStatus && u.provider.approvalStatus !== "approved" ? (
                    <Link href="/dashboard/admin?tab=approvals">
                      <RowButton variant="outline">{t.adm.review} →</RowButton>
                    </Link>
                  ) : (
                    u.provider && (
                      <RowButton variant="outline" disabled={busy !== null} onClick={() => toggleVerify(u)}>
                        {u.provider.verified ? t.flow.unverify : t.flow.verify}
                      </RowButton>
                    )
                  )}
                  {u.role !== "admin" && (
                    <RowButton variant={u.suspended ? "outline" : "danger"} disabled={busy !== null} onClick={() => toggleSuspend(u)}>
                      {u.suspended ? t.flow.unsuspend : t.flow.suspend}
                    </RowButton>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel
        icon={Banknote}
        tone="amber"
        title={t.flow.pendingPayouts}
        action={
          payouts.total > 0 ? (
            <span className="rounded-full bg-teal-600 px-2.5 py-0.5 text-xs font-bold text-white">{money(payouts.total, { cents: true })}</span>
          ) : undefined
        }
        bodyClassName="p-0"
      >
        {payouts.payments.length === 0 ? (
          <EmptyState icon={Banknote} title={t.flow.noPendingPayouts} />
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {payouts.payments.map((p) => (
              <li key={p._id} className="flex items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">{p.provider?.businessName || "Provider"}</div>
                  <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {p.provider?.user?.email} · {i.date(p.createdAt)}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <span className="text-base font-extrabold text-slate-900 dark:text-white">{money(p.providerAmount, { cents: true })}</span>
                  <RowButton variant="success" disabled={busy !== null} onClick={() => markPaid(p)}>
                    {t.flow.markPaid}
                  </RowButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
