"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Briefcase, CalendarCheck, DollarSign, TrendingUp, XCircle, Loader2, RefreshCw, Star, Percent, Repeat, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/language-provider";
import { apiFetch } from "@/lib/api";
import AdminTools from "@/components/AdminTools";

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
    service: { name: string } | null;
    status: string;
    price?: number;
    date: string;
    createdAt: string;
  }[];
}

const STATUS_COLORS: Record<string, string> = {
  Pending: "bg-yellow-100 text-yellow-800",
  Accepted: "bg-blue-100 text-blue-800",
  "On the Way": "bg-indigo-100 text-indigo-800",
  "In Progress": "bg-purple-100 text-purple-800",
  Completed: "bg-green-100 text-green-800",
  Paid: "bg-emerald-100 text-emerald-800",
  Cancelled: "bg-red-100 text-red-800",
};

export default function AdminDashboard() {
  const { t } = useLanguage();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = async () => {
    setLoading(true);
    setError(null);
    try {
      setStats(await apiFetch<AdminStats>("/api/admin/stats"));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const money = (n: number) =>
    `$${(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const statCards = stats
    ? [
        { title: t.adminDash.totalUsers, value: stats.totalUsers.toLocaleString(), icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
        { title: t.adminDash.totalProviders, value: stats.totalProviders.toLocaleString(), icon: Briefcase, color: "text-violet-600", bg: "bg-violet-50" },
        { title: t.adminDash.activeBookings, value: stats.activeBookings.toLocaleString(), icon: CalendarCheck, color: "text-amber-600", bg: "bg-amber-50" },
        { title: t.adminDash.totalRevenue, value: money(stats.totalRevenue), icon: DollarSign, color: "text-emerald-600", bg: "bg-emerald-50" },
        { title: t.adminDash.completedBookings, value: stats.completedBookings.toLocaleString(), icon: TrendingUp, color: "text-green-600", bg: "bg-green-50" },
        { title: t.adminDash.cancelledBookings, value: stats.cancelledBookings.toLocaleString(), icon: XCircle, color: "text-red-600", bg: "bg-red-50" },
        { title: t.flow.proProviders, value: (stats.proProviders || 0).toLocaleString(), icon: Star, color: "text-amber-600", bg: "bg-amber-50" },
        { title: t.flow.commission, value: money(stats.commissionRevenue), icon: Percent, color: "text-teal-600", bg: "bg-teal-50" },
        { title: t.flow.subscriptions, value: money(stats.subscriptionRevenue), icon: Repeat, color: "text-sky-600", bg: "bg-sky-50" },
        { title: t.flow.bookingVolume, value: money(stats.grossBookingValue), icon: Wallet, color: "text-slate-600", bg: "bg-slate-100" },
      ]
    : [];

  return (
    <div className="p-8 space-y-8 min-h-screen bg-slate-50">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t.adminDash.title}</h1>
          <p className="text-muted-foreground mt-1">{t.adminDash.subtitle}</p>
        </div>
        <Button
          variant="outline"
          onClick={fetchStats}
          disabled={loading}
          className="gap-2"
          id="admin-refresh-btn"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Error state */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700 text-sm">
          <strong>Error:</strong> {error}. {t.adminDash.adminOnly}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && !stats && (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-10 w-10 animate-spin text-slate-400" />
        </div>
      )}

      {/* Stat Cards */}
      {stats && (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {statCards.map((card) => (
              <Card key={card.title} className="shadow-sm hover:shadow-md transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {card.title}
                  </CardTitle>
                  <div className={`p-2 rounded-lg ${card.bg}`}>
                    <card.icon className={`h-4 w-4 ${card.color}`} />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{card.value}</div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Recent Bookings Table */}
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>{t.adminDash.recentBookings}</CardTitle>
            </CardHeader>
            <CardContent>
              {stats.recentBookings.length === 0 ? (
                <p className="text-muted-foreground text-sm py-8 text-center">{t.adminDash.noBookings}</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-muted-foreground">
                        <th className="pb-3 pr-4 font-medium">{t.adminDash.customer}</th>
                        <th className="pb-3 pr-4 font-medium">{t.adminDash.service}</th>
                        <th className="pb-3 pr-4 font-medium">{t.adminDash.date}</th>
                        <th className="pb-3 pr-4 font-medium">{t.adminDash.price}</th>
                        <th className="pb-3 font-medium">{t.adminDash.status}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {stats.recentBookings.map((booking) => (
                        <tr key={booking._id} className="hover:bg-slate-50">
                          <td className="py-3 pr-4">
                            <div className="font-medium">
                              {booking.customer?.name ?? "—"}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {booking.customer?.email ?? ""}
                            </div>
                          </td>
                          <td className="py-3 pr-4">
                            {booking.service?.name ?? "—"}
                          </td>
                          <td className="py-3 pr-4">
                            {new Date(booking.date).toLocaleDateString()}
                          </td>
                          <td className="py-3 pr-4">
                            {booking.price != null
                              ? `$${booking.price.toFixed(2)}`
                              : "—"}
                          </td>
                          <td className="py-3">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                STATUS_COLORS[booking.status] ??
                                "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {booking.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <AdminTools />
        </>
      )}
    </div>
  );
}
