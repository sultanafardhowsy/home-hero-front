"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/components/language-provider";
import { ApiError, apiFetch } from "@/lib/api";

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
    plan: "free" | "pro";
    verified?: boolean;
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

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {error && (
        <div className="lg:col-span-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      <Card className="lg:col-span-2 shadow-sm">
        <CardHeader className="space-y-3">
          <CardTitle>{t.flow.usersTitle}</CardTitle>
          <div className="flex gap-2">
            <Input placeholder={t.flow.searchUsers} value={query} onChange={(e) => setQuery(e.target.value)} className="h-9" />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="h-9 rounded-md border bg-white px-2 text-sm"
              aria-label="Role"
            >
              <option value="">All</option>
              <option value="customer">Customers</option>
              <option value="provider">Providers</option>
              <option value="admin">Admins</option>
            </select>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <tbody className="divide-y">
              {users.map((u) => (
                <tr key={u._id} className={u.suspended ? "bg-red-50/50" : ""}>
                  <td className="py-2 pr-3">
                    <div className="font-medium">{u.provider?.businessName || u.name}</div>
                    <div className="text-xs text-muted-foreground">{u.email}</div>
                  </td>
                  <td className="py-2 pr-3 space-x-1 whitespace-nowrap">
                    <Badge variant="outline" className="capitalize">{u.role}</Badge>
                    {u.provider?.plan === "pro" && <Badge className="bg-amber-100 text-amber-800">PRO</Badge>}
                    {u.provider?.verified && <Badge className="bg-sky-100 text-sky-800">✓</Badge>}
                    {u.suspended && <Badge className="bg-red-100 text-red-800">{t.flow.suspended}</Badge>}
                  </td>
                  <td className="py-2 text-right whitespace-nowrap space-x-1">
                    {u.provider && (
                      <Button size="sm" variant="outline" className="h-7 text-xs" disabled={busy !== null} onClick={() => toggleVerify(u)}>
                        {u.provider.verified ? t.flow.unverify : t.flow.verify}
                      </Button>
                    )}
                    {u.role !== "admin" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className={`h-7 text-xs ${u.suspended ? "" : "text-red-600 border-red-200"}`}
                        disabled={busy !== null}
                        onClick={() => toggleSuspend(u)}
                      >
                        {u.suspended ? t.flow.unsuspend : t.flow.suspend}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>
            {t.flow.pendingPayouts}
            {payouts.total > 0 && <span className="ml-2 text-base text-amber-700">${payouts.total.toFixed(2)}</span>}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {payouts.payments.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">{t.flow.noPendingPayouts}</p>
          ) : (
            payouts.payments.map((p) => (
              <div key={p._id} className="flex items-center justify-between gap-2 border-b pb-2 last:border-0">
                <div>
                  <div className="text-sm font-medium">{p.provider?.businessName || "Provider"}</div>
                  <div className="text-xs text-muted-foreground">
                    {p.provider?.user?.email} · {new Date(p.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold">${p.providerAmount.toFixed(2)}</div>
                  <Button size="sm" variant="outline" className="h-7 text-xs mt-1" disabled={busy !== null} onClick={() => markPaid(p)}>
                    {t.flow.markPaid}
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
