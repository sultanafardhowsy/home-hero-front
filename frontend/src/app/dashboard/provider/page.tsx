"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  BadgeCheck, Banknote, Briefcase, CalendarDays, CheckCircle2, Clock, Crown, Hourglass, Inbox, MapPin,
  MessageCircle, Navigation, Pencil, Play, Settings2, Star, Wallet, X,
} from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useMoney } from "@/lib/money";
import { useI18n } from "@/lib/i18n";
import { REALTIME_ENABLED, ApiError, apiFetch, getStoredUser, StoredUser, BookingStatus } from "@/lib/api";
import {
  BannerBadge, BannerButton, DashboardLoading, DashboardShell, EmptyState, HeroBanner, Meta, Notice, Panel,
  RowButton, StatCard, StatusPill, Tile, initialsOf,
} from "@/components/dashboard/ui";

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
  service?: { name: string; image?: string };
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

type NoticeState = { kind: "info" | "success" | "error"; text: string } | null;

function ProviderDashboardContent() {
  const { t } = useLanguage();
  const { money, isTaka } = useMoney();
  const i = useI18n();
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
  const [notice, setNotice] = useState<NoticeState>(null);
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
    if (!businessName.trim()) { setNotice({ kind: "error", text: t.ui.enterBusinessName }); return; }
    if (selectedSkills.length === 0) { setNotice({ kind: "error", text: t.ui.selectOneService }); return; }
    setProfileLoading(true);
    try {
      const data = await apiFetch<ProviderProfile>("/api/providers/me", {
        method: "PATCH",
        body: { businessName, skills: selectedSkills, pricing: Number(pricing), experience, serviceArea, availability },
      });
      applyProfile(data);
      setShowSetup(false);
      setNotice({ kind: "success", text: t.ui.profileUpdated });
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

  if (loading || !user) return <DashboardLoading label={t.common.loading} />;

  const pendingBookings = bookings.filter((b) => b.status === "Pending");
  const activeBookings = bookings.filter((b) => ["Accepted", "Paid", "On the Way", "In Progress"].includes(b.status));
  const completedBookings = bookings.filter((b) => b.status === "Completed");
  const displayName = profile?.businessName || user.name;

  const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100";
  const labelCls = "text-sm font-medium text-slate-700 dark:text-slate-300";

  const jobActions = (b: Booking) => {
    const busy = busyId !== null;
    const label = (text: string) => (busyId === b._id ? t.common.processing : text);
    switch (b.status) {
      case "Accepted":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-teal-50 px-3 py-2 text-xs font-medium text-teal-700 dark:bg-teal-500/10 dark:text-teal-300">
            <Hourglass className="h-3.5 w-3.5" /> {t.flow.awaitingPayment}
          </span>
        );
      case "Paid":
        return (
          <>
            <RowButton variant="outline" disabled={busy} onClick={() => updateStatus(b._id, "On the Way")}>
              <Navigation className="h-4 w-4" /> {label(t.flow.onMyWay)}
            </RowButton>
            <RowButton disabled={busy} onClick={() => updateStatus(b._id, "In Progress")}>
              <Play className="h-4 w-4" /> {label(t.flow.startJob)}
            </RowButton>
          </>
        );
      case "On the Way":
        return (
          <RowButton disabled={busy} onClick={() => updateStatus(b._id, "In Progress")}>
            <Play className="h-4 w-4" /> {label(t.flow.startJob)}
          </RowButton>
        );
      case "In Progress":
        return (
          <RowButton variant="success" disabled={busy} onClick={() => updateStatus(b._id, "Completed")}>
            <CheckCircle2 className="h-4 w-4" /> {label(t.flow.completeJob)}
          </RowButton>
        );
      default:
        return null;
    }
  };

  const jobRow = (booking: Booking, actions: React.ReactNode) => (
    <li key={booking._id} className="p-5 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
      <div className="flex items-start gap-4">
        <Tile>{booking.service?.image || "🛠️"}</Tile>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-slate-900 dark:text-white">{i.serviceName(booking.service?.name) || "Home Service"}</h3>
            <span className="text-lg font-extrabold text-slate-900 dark:text-white">{money(booking.price || 0)}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm text-slate-600 dark:text-slate-300">{booking.customer?.name || "Customer"}</p>
            {booking.status !== "Pending" && <StatusPill status={booking.status} label={t.flow.status[booking.status]} />}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <Meta icon={CalendarDays}>{i.date(booking.date)}</Meta>
            <Meta icon={Clock}>{i.num(booking.time)}</Meta>
            <Meta icon={MapPin}>{booking.address}</Meta>
          </div>
          {booking.notes && (
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm italic text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
              “{booking.notes}”
            </p>
          )}
          {booking.providerEarnings != null && (
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">+{money(booking.providerEarnings)} {t.flow.afterFee}</p>
          )}
          {actions && <div className="flex flex-wrap items-center gap-2 pt-2">{actions}</div>}
        </div>
      </div>
    </li>
  );

  return (
    <DashboardShell>
      <HeroBanner
        initials={initialsOf(displayName)}
        eyebrow={t.providerDash.welcome}
        title={displayName}
        subtitle={t.providerDash.subtitle}
        badges={
          <>
            <BannerBadge tone={isPro ? "gold" : "light"}>
              {isPro && <Crown className="h-3.5 w-3.5" />} {isPro ? t.flow.proPlan : t.flow.freePlan}
            </BannerBadge>
            {profile?.verified && (
              <BannerBadge tone="sky">
                <BadgeCheck className="h-3.5 w-3.5" /> {t.flow.verified}
              </BannerBadge>
            )}
            {(profile?.reviewCount || 0) > 0 && (
              <BannerBadge>
                <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" /> {profile!.rating.toFixed(1)} ({profile!.reviewCount})
              </BannerBadge>
            )}
          </>
        }
        actions={
          <>
            <BannerButton variant={isPro ? "secondary" : "gold"} onClick={openBilling} disabled={billingLoading}>
              <Crown className="h-4 w-4" />
              {billingLoading ? t.common.processing : isPro ? t.flow.manageBilling : t.flow.upgrade}
            </BannerButton>
            <BannerButton onClick={() => setShowSetup(!showSetup)}>
              {showSetup ? <X className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
              {showSetup ? t.ui.close : t.ui.editProfile}
            </BannerButton>
          </>
        }
      />

      {notice && <Notice kind={notice.kind} text={notice.text} onClose={() => setNotice(null)} />}

      {showSetup && (
        <Panel
          icon={Settings2}
          title={profile?.skills?.length === 0 ? t.ui.completeProfileTitle : t.ui.editProfileTitle}
          subtitle={
            profile?.skills?.length === 0
              ? t.ui.completeProfileText
              : t.ui.editProfileText
          }
        >
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-1.5">
                <span className={labelCls}>{t.ui.businessName}</span>
                <input className={inputCls} placeholder={t.ui.businessNamePlaceholder} value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
              </label>
              <label className="space-y-1.5">
                <span className={labelCls}>{t.ui.hourlyRate}</span>
                <input className={inputCls} type="number" min={0} placeholder="75" value={pricing} onChange={(e) => setPricing(e.target.value)} />
                {isTaka && Number(pricing) > 0 && <span className="text-xs text-slate-500 dark:text-slate-400">≈ {money(Number(pricing))}</span>}
              </label>
              <label className="space-y-1.5">
                <span className={labelCls}>{t.ui.experience}</span>
                <input className={inputCls} placeholder={t.ui.experiencePlaceholder} value={experience} onChange={(e) => setExperience(e.target.value)} />
              </label>
              <label className="space-y-1.5">
                <span className={labelCls}>{t.flow.serviceArea}</span>
                <input className={inputCls} placeholder={t.flow.serviceAreaPlaceholder} value={serviceArea} onChange={(e) => setServiceArea(e.target.value)} />
              </label>
            </div>

            <label className="flex w-fit cursor-pointer items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800/60 dark:text-slate-200 dark:ring-slate-700">
              <input type="checkbox" checked={availability} onChange={(e) => setAvailability(e.target.checked)} className="h-4 w-4 accent-teal-600" />
              {t.flow.acceptingJobs}
            </label>

            <div className="space-y-3">
              <p className={labelCls}>
                {t.ui.servicesLabel} <span className="font-normal text-slate-500 dark:text-slate-400">{isPro ? t.flow.skillsHintPro : t.flow.skillsHintFree}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {allSkills.map((skill) => {
                  const on = selectedSkills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => toggleSkill(skill)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-all ${
                        on
                          ? "bg-teal-600 text-white shadow-md shadow-teal-600/20"
                          : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-teal-400 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
                      }`}
                    >
                      {on && <CheckCircle2 className="h-4 w-4" />} {i.category(skill)}
                    </button>
                  );
                })}
              </div>
              {!isPro && (
                <div className="flex flex-col gap-3 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 p-4 ring-1 ring-amber-200 sm:flex-row sm:items-center dark:from-amber-500/10 dark:to-orange-500/10 dark:ring-amber-500/30">
                  <Crown className="h-5 w-5 shrink-0 text-amber-500" />
                  <span className="flex-1 text-sm text-amber-900 dark:text-amber-200">{t.flow.freeLimit}</span>
                  <button
                    type="button"
                    onClick={openBilling}
                    disabled={billingLoading}
                    className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-amber-950 shadow-sm hover:bg-amber-300 disabled:opacity-60"
                  >
                    {t.flow.upgrade}
                  </button>
                </div>
              )}
              {!!profile?.inactiveSkills?.length && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.flow.hiddenServices} {profile.inactiveSkills.map((s) => i.category(s)).join(", ")}
                </p>
              )}
            </div>

            <RowButton onClick={saveProfile} disabled={profileLoading}>
              {profileLoading ? t.common.loading : t.ui.saveProfile}
            </RowButton>
          </div>
        </Panel>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard icon={Inbox} tone="amber" label={t.providerDash.newBookings} value={i.num(pendingBookings.length)} />
        <StatCard icon={Briefcase} tone="blue" label={t.providerDash.activeJobs} value={i.num(activeBookings.length)} />
        <StatCard icon={CheckCircle2} tone="emerald" label={t.providerDash.completed} value={i.num(completedBookings.length)} />
        <StatCard
          icon={Wallet}
          tone="teal"
          label={t.providerDash.totalEarnings}
          value={money(earned)}
          hint={
            pendingPayout > 0 ? (
              <span className="font-medium text-amber-600 dark:text-amber-400">
                {money(pendingPayout)} {t.flow.pendingPayout}
              </span>
            ) : (
              t.flow.afterFee
            )
          }
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          icon={Inbox}
          tone="amber"
          title={t.ui.incomingRequests}
          action={
            pendingBookings.length > 0 ? (
              <span className="rounded-full bg-teal-600 px-2.5 py-0.5 text-xs font-bold text-white">{i.num(pendingBookings.length)}</span>
            ) : undefined
          }
          bodyClassName="p-0"
        >
          {pendingBookings.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title={t.ui.noPending}
              text={!profile?.skills || profile.skills.length === 0 ? t.ui.completeToAppear : undefined}
            />
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {pendingBookings.map((booking) =>
                jobRow(
                  booking,
                  <>
                    <RowButton variant="success" disabled={busyId !== null} onClick={() => updateStatus(booking._id, "Accepted")}>
                      <CheckCircle2 className="h-4 w-4" /> {t.ui.accept}
                    </RowButton>
                    <RowButton variant="danger" disabled={busyId !== null} onClick={() => updateStatus(booking._id, "Cancelled")}>
                      <X className="h-4 w-4" /> {t.ui.decline}
                    </RowButton>
                  </>
                )
              )}
            </ul>
          )}
        </Panel>

        <Panel icon={Briefcase} tone="blue" title={t.ui.activeJobs} bodyClassName="p-0">
          {activeBookings.length === 0 && completedBookings.length === 0 ? (
            <EmptyState icon={Briefcase} title={t.ui.noActiveJobs} />
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {[...activeBookings, ...completedBookings.slice(0, 3)].map((booking) =>
                jobRow(
                  booking,
                  <>
                    {jobActions(booking)}
                    {REALTIME_ENABLED && booking.status !== "Completed" && (
                      <Link href={`/chat?bookingId=${booking._id}`}>
                        <RowButton variant="ghost">
                          <MessageCircle className="h-4 w-4" /> {t.flow.chat}
                        </RowButton>
                      </Link>
                    )}
                  </>
                )
              )}
            </ul>
          )}
        </Panel>

        <Panel
          icon={Banknote}
          tone="emerald"
          title={t.flow.payoutsTitle}
          action={
            connect?.payoutsEnabled ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30">
                <CheckCircle2 className="h-3.5 w-3.5" /> {t.ui.active}
              </span>
            ) : undefined
          }
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <p className="flex-1 text-sm text-slate-600 dark:text-slate-300">
              {connect?.payoutsEnabled ? t.flow.payoutsConnected : connect?.connected ? t.flow.payoutsIncomplete : t.flow.payoutsNotSetup}
            </p>
            <RowButton variant={connect?.payoutsEnabled ? "outline" : "primary"} onClick={openConnect} disabled={billingLoading}>
              <Banknote className="h-4 w-4" />
              {connect?.payoutsEnabled ? t.flow.payoutDashboard : connect?.connected ? t.flow.continueSetup : t.flow.setupPayouts}
            </RowButton>
          </div>
        </Panel>

        <Panel
          icon={Star}
          tone="amber"
          title={t.flow.recentReviews}
          action={
            profile && (profile.reviewCount || 0) > 0 ? (
              <span className="inline-flex items-center gap-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {i.num(profile.rating.toFixed(1))}
                <span className="font-normal text-slate-500 dark:text-slate-400">({i.num(profile.reviewCount || 0)})</span>
              </span>
            ) : undefined
          }
          bodyClassName="max-h-96 overflow-y-auto"
        >
          {reviews.length === 0 ? (
            <EmptyState icon={Star} title={t.flow.noReviews} />
          ) : (
            <div className="space-y-4">
              {reviews.slice(0, 10).map((r) => (
                <div key={r._id} className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star key={n} className={`h-4 w-4 ${n <= r.rating ? "fill-amber-400 text-amber-400" : "text-slate-300 dark:text-slate-600"}`} />
                      ))}
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {r.customer?.name} · {i.date(r.createdAt)}
                    </span>
                  </div>
                  {r.comment && <p className="mt-2 text-sm text-slate-700 dark:text-slate-200">{r.comment}</p>}
                  {r.reply ? (
                    <p className="mt-3 border-l-2 border-teal-400 pl-3 text-sm text-slate-600 dark:text-slate-300">{r.reply}</p>
                  ) : (
                    <div className="mt-3 flex gap-2">
                      <input
                        className={`${inputCls} py-2`}
                        placeholder={t.flow.replyPlaceholder}
                        value={replyDrafts[r._id] || ""}
                        maxLength={1000}
                        onChange={(e) => setReplyDrafts((d) => ({ ...d, [r._id]: e.target.value }))}
                      />
                      <RowButton variant="outline" onClick={() => sendReply(r._id)}>
                        {t.flow.sendReply}
                      </RowButton>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </DashboardShell>
  );
}

export default function ProviderDashboard() {
  const { t } = useLanguage();
  return (
    <Suspense fallback={<DashboardLoading label={t.ui.loadingDashboard} />}>
      <ProviderDashboardContent />
    </Suspense>
  );
}
