"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLanguage } from "@/components/language-provider";
import { REALTIME_ENABLED, ApiError, apiFetch, getStoredUser, StoredUser, BookingStatus, STATUS_STYLES } from "@/lib/api";

interface Booking {
  _id: string;
  date: string;
  time: string;
  status: BookingStatus;
  address: string;
  notes?: string;
  price: number;
  providerEarnings?: number;
  cancelledBy?: string;
  service?: { name: string };
  customer?: { name: string; email: string; phone?: string };
}

interface ProviderProfile {
  _id: string;
  businessName: string;
  skills: string[];
  inactiveSkills?: string[];
  pricing: number;
  experience?: string;
  serviceArea?: string;
  availability?: boolean;
  rating: number;
  plan: "free" | "pro";
  serviceLimit: number | null; // null = unlimited
  verified?: boolean;
  reviewCount?: number;
}

interface ConnectStatus {
  connected: boolean;
  payoutsEnabled: boolean;
  detailsSubmitted: boolean;
}

interface Review {
  _id: string;
  rating: number;
  comment?: string;
  reply?: string;
  createdAt: string;
  customer?: { name: string };
  service?: { name: string };
}

// Used if the service catalog can't be loaded.
const FALLBACK_SKILLS = [
  "Plumbing", "Electrical", "Cleaning", "Painting",
  "Gardening", "Assembly", "Roofing", "HVAC", "Carpentry", "Pest Control",
];

type Notice = { kind: "info" | "success" | "error"; text: string } | null;

function ProviderDashboardContent() {
  const { t } = useLanguage();
  const [user, setUser] = useState<StoredUser | null>(null);
  const [profile, setProfile] = useState<ProviderProfile | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [earned, setEarned] = useState(0);
  const [pendingPayout, setPendingPayout] = useState(0);
  const [connect, setConnect] = useState<ConnectStatus | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [allSkills, setAllSkills] = useState<string[]>(FALLBACK_SKILLS);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [billingLoading, setBillingLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showSetup, setShowSetup] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [businessName, setBusinessName] = useState("");
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [pricing, setPricing] = useState("75");
  const [experience, setExperience] = useState("");
  const [serviceArea, setServiceArea] = useState("");
  const [availability, setAvailability] = useState(true);
  const verifiedSession = useRef<string | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();

  const applyProfile = (data: ProviderProfile) => {
    setProfile(data);
    setBusinessName(data.businessName || "");
    setSelectedSkills(data.skills || []);
    setPricing(String(data.pricing ?? 75));
    setExperience(data.experience || "");
    setServiceArea(data.serviceArea || "");
    setAvailability(data.availability !== false);
  };

  const fetchBookings = useCallback(async () => {
    const [list, payments] = await Promise.all([
      apiFetch<Booking[]>("/api/bookings"),
      apiFetch<{ totals: { earned?: number; pendingPayout?: number } }>("/api/payments/me"),
    ]);
    setBookings(Array.isArray(list) ? list : []);
    setEarned(payments?.totals?.earned || 0);
    setPendingPayout(payments?.totals?.pendingPayout || 0);
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [me] = await Promise.all([
        apiFetch<ProviderProfile>("/api/providers/me"),
        fetchBookings(),
        apiFetch<{ category: string }[]>("/api/services", { auth: false })
          .then((list) => {
            const cats = [...new Set(list.map((s) => s.category))];
            if (cats.length) setAllSkills(cats);
          })
          .catch(() => undefined),
      ]);
      applyProfile(me);
      if (!me.skills || me.skills.length === 0) setShowSetup(true);
      // Payout status and reviews are extras: the dashboard works without them.
      apiFetch<ConnectStatus>("/api/payments/connect/status").then(setConnect).catch(() => setConnect(null));
      apiFetch<Review[]>(`/api/providers/${me._id}/reviews`, { auth: false }).then(setReviews).catch(() => undefined);
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 401) router.push("/login");
      else setNotice({ kind: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }, [fetchBookings, router]);

  useEffect(() => {
    const stored = getStoredUser();
    if (!stored) { router.push("/login"); return; }
    if (stored.role !== "provider") { router.push("/dashboard/customer"); return; }
    setUser(stored);
    loadDashboard();
  }, [router, loadDashboard]);

  // Back from the Pro plan checkout: confirm the subscription with the server.
  useEffect(() => {
    if (!user) return;
    const sessionId = searchParams.get("session_id");
    if (!searchParams.get("success") || !sessionId || verifiedSession.current === sessionId) return;
    verifiedSession.current = sessionId;

    setNotice({ kind: "info", text: t.flow.proConfirming });
    apiFetch<{ plan?: string }>("/api/payments/verify-session", { method: "POST", body: { sessionId } })
      .then((data) =>
        setNotice(
          data.plan === "pro"
            ? { kind: "success", text: t.flow.proWelcome }
            : { kind: "info", text: t.flow.paymentPending }
        )
      )
      .catch((err) => setNotice({ kind: "error", text: err.message }))
      .finally(() => {
        loadDashboard();
        router.replace("/dashboard/provider");
      });
  }, [searchParams, user, router, loadDashboard, t]);

  // Back from Stripe Connect onboarding.
  useEffect(() => {
    if (!user) return;
    const state = searchParams.get("connect");
    if (!state) return;
    router.replace("/dashboard/provider");
    if (state === "refresh") {
      // The onboarding link expired: get a fresh one.
      apiFetch<{ url: string }>("/api/payments/connect/onboard", { method: "POST" })
        .then((d) => window.location.assign(d.url))
        .catch((e) => setNotice({ kind: "error", text: (e as ApiError).message }));
    } else {
      apiFetch<ConnectStatus>("/api/payments/connect/status")
        .then((st) => {
          setConnect(st);
          setNotice(st.payoutsEnabled
            ? { kind: "success", text: t.flow.payoutsConnected }
            : { kind: "info", text: t.flow.payoutsIncomplete });
        })
        .catch((e) => setNotice({ kind: "error", text: (e as ApiError).message }));
    }
  }, [searchParams, user, router, t]);

  const openConnect = async () => {
    setBillingLoading(true);
    try {
      const path = connect?.payoutsEnabled ? "/api/payments/connect/dashboard" : "/api/payments/connect/onboard";
      const data = await apiFetch<{ url: string }>(path, { method: "POST" });
      window.location.assign(data.url);
    } catch (e) {
      setNotice({ kind: "error", text: (e as ApiError).message });
      setBillingLoading(false);
    }
  };

  const sendReply = async (reviewId: string) => {
    const reply = (replyDrafts[reviewId] || "").trim();
    if (!reply) return;
    try {
      const updated = await apiFetch<Review>(`/api/reviews/${reviewId}/reply`, { method: "PATCH", body: { reply } });
      setReviews((prev) => prev.map((r) => (r._id === reviewId ? { ...r, reply: updated.reply } : r)));
    } catch (e) {
      setNotice({ kind: "error", text: (e as ApiError).message });
    }
  };

  const isPro = profile?.plan === "pro";
  const limit = profile?.serviceLimit ?? null;

  const saveProfile = async () => {
    if (!businessName.trim()) { setNotice({ kind: "error", text: "Please enter your business name." }); return; }
    if (selectedSkills.length === 0) { setNotice({ kind: "error", text: "Please select at least one service." }); return; }
    setProfileLoading(true);
    try {
      const data = await apiFetch<ProviderProfile>("/api/providers/me", {
        method: "PATCH",
        body: { businessName, skills: selectedSkills, pricing: Number(pricing), experience, serviceArea, availability },
      });
      applyProfile(data);
      setShowSetup(false);
      setNotice({ kind: "success", text: "Profile updated!" });
    } catch (e) {
      const err = e as ApiError;
      setNotice({ kind: "error", text: err.code === "UPGRADE_REQUIRED" ? t.flow.freeLimit : err.message });
    } finally {
      setProfileLoading(false);
    }
  };

  const updateStatus = async (bookingId: string, status: BookingStatus) => {
    setBusyId(bookingId);
    try {
      await apiFetch(`/api/bookings/${bookingId}/status`, { method: "PATCH", body: { status } });
      await fetchBookings();
    } catch (e) {
      const err = e as ApiError;
      setNotice({ kind: "error", text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const openBilling = async () => {
    setBillingLoading(true);
    try {
      const path = isPro ? "/api/payments/billing-portal" : "/api/payments/create-checkout-session";
      const data = await apiFetch<{ url: string }>(path, { method: "POST" });
      window.location.assign(data.url);
    } catch (e) {
      const err = e as ApiError;
      setNotice({ kind: "error", text: err.message });
      setBillingLoading(false);
    }
  };

  // Free plan: choosing another service replaces the current one.
  const toggleSkill = (skill: string) => {
    setSelectedSkills((prev) => {
      if (prev.includes(skill)) return prev.filter((s) => s !== skill);
      if (limit !== null && prev.length >= limit) {
        return limit === 1 ? [skill] : prev;
      }
      return [...prev, skill];
    });
  };

  if (loading || !user) {
    return (
      <div className="p-8 min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-muted-foreground animate-pulse">{t.common.loading}</p>
      </div>
    );
  }

  const pendingBookings = bookings.filter((b) => b.status === "Pending");
  const activeBookings = bookings.filter((b) => ["Accepted", "Paid", "On the Way", "In Progress"].includes(b.status));
  const completedBookings = bookings.filter((b) => b.status === "Completed");

  const noticeStyles = {
    info: "bg-blue-50 border-blue-200 text-blue-800",
    success: "bg-green-50 border-green-200 text-green-800",
    error: "bg-red-50 border-red-200 text-red-800",
  };

  const jobActions = (b: Booking) => {
    const busy = busyId !== null;
    const btn = (label: string, status: BookingStatus, cls: string) => (
      <Button key={status} size="sm" disabled={busy} onClick={() => updateStatus(b._id, status)} className={`flex-1 ${cls}`}>
        {busyId === b._id ? t.common.processing : label}
      </Button>
    );
    switch (b.status) {
      case "Accepted":
        return <p className="text-xs text-blue-700">⏳ {t.flow.awaitingPayment}</p>;
      case "Paid":
        return [
          btn(t.flow.onMyWay, "On the Way", "bg-indigo-600 hover:bg-indigo-700 text-white"),
          btn(t.flow.startJob, "In Progress", "bg-violet-600 hover:bg-violet-700 text-white"),
        ];
      case "On the Way":
        return [btn(t.flow.startJob, "In Progress", "bg-violet-600 hover:bg-violet-700 text-white")];
      case "In Progress":
        return [btn(t.flow.completeJob, "Completed", "bg-teal-600 hover:bg-teal-700 text-white")];
      default:
        return null;
    }
  };

  return (
    <div className="p-8 space-y-8 min-h-screen bg-slate-50">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            {t.providerDash.welcome}
            <Badge className={isPro ? "bg-amber-100 text-amber-800 border-amber-200" : "bg-slate-100 text-slate-700"}>
              {isPro ? t.flow.proPlan : t.flow.freePlan}
            </Badge>
            {profile?.verified && <Badge className="bg-sky-100 text-sky-800 border-sky-200">✓ {t.flow.verified}</Badge>}
          </h1>
          <p className="text-muted-foreground">
            {profile?.businessName || user.name} · {t.providerDash.subtitle}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            onClick={openBilling}
            disabled={billingLoading}
            className={isPro ? "" : "bg-amber-500 hover:bg-amber-600 text-white"}
            variant={isPro ? "outline" : "default"}
          >
            {billingLoading ? t.common.processing : isPro ? t.flow.manageBilling : `⭐ ${t.flow.upgrade}`}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowSetup(!showSetup)}>
            {showSetup ? "Hide Profile" : "Edit Profile"}
          </Button>
        </div>
      </div>

      {notice && (
        <div className={`rounded-lg border p-4 text-sm flex justify-between items-start gap-4 ${noticeStyles[notice.kind]}`}>
          <span>{notice.text}</span>
          <button type="button" className="opacity-60 hover:opacity-100" onClick={() => setNotice(null)} aria-label="Dismiss">✕</button>
        </div>
      )}

      {showSetup && (
        <Card className="border-teal-200 bg-teal-50/30">
          <CardHeader>
            <CardTitle className="text-teal-800">
              {profile?.skills?.length === 0 ? "⚙️ Complete Your Provider Profile" : "Edit Your Profile"}
            </CardTitle>
            <CardDescription>
              {profile?.skills?.length === 0
                ? "Set your business name and services so customers can find and book you."
                : "Update your business information and services."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="businessName">Business Name *</Label>
                <Input id="businessName" placeholder="e.g. John's Plumbing Services" value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pricing">Hourly Rate (USD) *</Label>
                <Input id="pricing" type="number" min={0} placeholder="75" value={pricing} onChange={(e) => setPricing(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="experience">Years of Experience</Label>
                <Input id="experience" placeholder="e.g. 5 years" value={experience} onChange={(e) => setExperience(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="serviceArea">{t.flow.serviceArea}</Label>
                <Input id="serviceArea" placeholder={t.flow.serviceAreaPlaceholder} value={serviceArea} onChange={(e) => setServiceArea(e.target.value)} />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={availability} onChange={(e) => setAvailability(e.target.checked)} className="h-4 w-4 accent-teal-600" />
              {t.flow.acceptingJobs}
            </label>
            <div className="space-y-2">
              <Label>
                Services *{" "}
                <span className="text-muted-foreground font-normal">{isPro ? t.flow.skillsHintPro : t.flow.skillsHintFree}</span>
              </Label>
              <div className="flex flex-wrap gap-2">
                {allSkills.map((skill) => (
                  <button
                    key={skill} type="button" onClick={() => toggleSkill(skill)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                      selectedSkills.includes(skill)
                        ? "bg-teal-600 text-white border-teal-600"
                        : "bg-white text-slate-600 border-slate-300 hover:border-teal-400"
                    }`}
                  >{skill}</button>
                ))}
              </div>
              {!isPro && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-md bg-amber-50 border border-amber-200 p-3 text-sm text-amber-900">
                  <span className="flex-1">{t.flow.freeLimit}</span>
                  <Button size="sm" onClick={openBilling} disabled={billingLoading} className="bg-amber-500 hover:bg-amber-600 text-white">
                    {t.flow.upgrade}
                  </Button>
                </div>
              )}
              {!!profile?.inactiveSkills?.length && (
                <p className="text-xs text-slate-500">
                  {t.flow.hiddenServices} {profile.inactiveSkills.join(", ")}
                </p>
              )}
            </div>
            <Button onClick={saveProfile} disabled={profileLoading} className="bg-teal-600 hover:bg-teal-700 text-white">
              {profileLoading ? t.common.loading : t.common.save + " Profile"}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">{t.providerDash.newBookings}</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-amber-600">{pendingBookings.length}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">{t.providerDash.activeJobs}</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-blue-600">{activeBookings.length}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">{t.providerDash.completed}</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-green-600">{completedBookings.length}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">{t.providerDash.totalEarnings}</CardTitle>
            <CardDescription className="text-xs">{t.flow.afterFee}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-teal-700">${earned.toFixed(2)}</div>
            {pendingPayout > 0 && (
              <p className="text-xs text-amber-700 mt-1">${pendingPayout.toFixed(2)} {t.flow.pendingPayout}</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Payouts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {t.flow.payoutsTitle}
              {connect?.payoutsEnabled && <Badge className="bg-green-100 text-green-800">✓</Badge>}
            </CardTitle>
            <CardDescription>
              {connect?.payoutsEnabled
                ? t.flow.payoutsConnected
                : connect?.connected
                  ? t.flow.payoutsIncomplete
                  : t.flow.payoutsNotSetup}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button size="sm" variant={connect?.payoutsEnabled ? "outline" : "default"} onClick={openConnect} disabled={billingLoading}>
              {connect?.payoutsEnabled ? t.flow.payoutDashboard : connect?.connected ? t.flow.continueSetup : t.flow.setupPayouts}
            </Button>
          </CardContent>
        </Card>

        {/* Reviews */}
        <Card>
          <CardHeader>
            <CardTitle>
              {t.flow.recentReviews}
              {profile && (profile.reviewCount || 0) > 0 && (
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  ⭐ {profile.rating.toFixed(1)} ({profile.reviewCount})
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 max-h-80 overflow-y-auto">
            {reviews.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">{t.flow.noReviews}</p>
            ) : (
              reviews.slice(0, 10).map((r) => (
                <div key={r._id} className="space-y-1 border-b pb-3 last:border-0">
                  <div className="flex justify-between text-sm">
                    <span className="text-amber-500">{"★".repeat(r.rating)}<span className="text-slate-300">{"★".repeat(5 - r.rating)}</span></span>
                    <span className="text-xs text-muted-foreground">{r.customer?.name} · {new Date(r.createdAt).toLocaleDateString()}</span>
                  </div>
                  {r.comment && <p className="text-sm text-slate-700">{r.comment}</p>}
                  {r.reply ? (
                    <p className="text-xs text-slate-500 border-l-2 pl-2">↳ {r.reply}</p>
                  ) : (
                    <div className="flex gap-2">
                      <Input
                        className="h-8 text-xs"
                        placeholder={t.flow.replyPlaceholder}
                        value={replyDrafts[r._id] || ""}
                        maxLength={1000}
                        onChange={(e) => setReplyDrafts((d) => ({ ...d, [r._id]: e.target.value }))}
                      />
                      <Button size="sm" variant="outline" className="h-8" onClick={() => sendReply(r._id)}>
                        {t.flow.sendReply}
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Incoming Requests */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Incoming Requests
              {pendingBookings.length > 0 && <Badge className="bg-amber-500 text-white">{pendingBookings.length}</Badge>}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {pendingBookings.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p className="text-sm">No pending requests yet.</p>
                {(!profile?.skills || profile.skills.length === 0) && (
                  <p className="text-xs mt-2 text-amber-600">Complete your profile above to appear in customer searches.</p>
                )}
              </div>
            ) : (
              pendingBookings.map((booking) => (
                <div key={booking._id} className="p-4 border rounded-lg space-y-3 bg-white">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-semibold text-slate-900">{booking.service?.name || "Home Service"}</h4>
                      <p className="text-sm text-slate-600">Client: {booking.customer?.name || "Customer"}</p>
                      <p className="text-sm text-slate-500">{new Date(booking.date).toLocaleDateString()} at {booking.time}</p>
                      <p className="text-sm text-slate-500">📍 {booking.address}</p>
                      {booking.notes && <p className="text-sm text-slate-500 italic">“{booking.notes}”</p>}
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-blue-700">${booking.price || 0}</div>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Button disabled={busyId !== null} onClick={() => updateStatus(booking._id, "Accepted")} className="w-full bg-green-600 hover:bg-green-700 text-white">✓ Accept</Button>
                    <Button disabled={busyId !== null} onClick={() => updateStatus(booking._id, "Cancelled")} variant="outline" className="w-full text-red-600 border-red-200 hover:bg-red-50">✕ Decline</Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Active Jobs */}
        <Card>
          <CardHeader><CardTitle>Active Jobs &amp; Schedule</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {activeBookings.length === 0 && completedBookings.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">No active or completed jobs yet.</p>
            ) : (
              [...activeBookings, ...completedBookings.slice(0, 3)].map((booking) => (
                <div key={booking._id} className="p-4 border rounded-lg space-y-2 bg-white">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h4 className="font-semibold text-slate-900">{booking.service?.name || "Home Service"}</h4>
                      <p className="text-sm text-slate-600">Client: {booking.customer?.name || "Customer"}</p>
                      <p className="text-sm text-slate-500">{new Date(booking.date).toLocaleDateString()} at {booking.time}</p>
                      <p className="text-xs text-slate-500">📍 {booking.address}</p>
                    </div>
                    <div className="text-right space-y-1">
                      <Badge variant="outline" className={STATUS_STYLES[booking.status]}>
                        {t.flow.status[booking.status] || booking.status}
                      </Badge>
                      {booking.providerEarnings != null && (
                        <p className="text-xs text-teal-700 font-semibold">+${booking.providerEarnings}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    {jobActions(booking)}
                    {REALTIME_ENABLED && booking.status !== "Completed" && (
                      <Link href={`/chat?bookingId=${booking._id}`}>
                        <Button size="sm" variant="ghost">💬 {t.flow.chat}</Button>
                      </Link>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function ProviderDashboard() {
  return (
    <Suspense fallback={<div className="p-8">Loading dashboard...</div>}>
      <ProviderDashboardContent />
    </Suspense>
  );
}
