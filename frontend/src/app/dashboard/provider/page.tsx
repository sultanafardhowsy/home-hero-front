"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  BadgeCheck, Banknote, Briefcase, CalendarDays, CheckCircle2, Clock, Crown, Hourglass, Inbox, MapPin,
  MessageCircle, Navigation, Pencil, Play, Settings2, Star, Wallet, X, Eye,
} from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useMoney } from "@/lib/money";
import { useI18n } from "@/lib/i18n";
import MyServices from "@/components/provider/MyServices";
import ApprovalCard from "@/components/provider/ApprovalCard";
import Insights from "@/components/provider/Insights";
import { DisputeDetails } from "@/components/booking/Dispute";
import {
  REALTIME_ENABLED, ApiError, apiFetch, getStoredUser, StoredUser, BookingStatus, BookingSnapshot, Entitlement, WorkingDay, Approval,
} from "@/lib/api";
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
  service?: { name: string; image?: string }; // bookings made before services were provider-owned
  snapshot?: BookingSnapshot;
  category?: { icon?: string };
  listing?: { images?: string[] };
  paidAt?: string;
  customer?: { name: string; email: string; phone?: string };
}

interface ProviderProfile extends Approval {
  _id: string;
  businessName: string;
  experience?: string;
  serviceArea?: string;
  availability?: boolean;
  workingHours?: WorkingDay[];
  rating: number;
  plan: string;
  entitlement: Entitlement;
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
  customerName?: string;
  serviceTitle?: string;
}

// Working-hours editor: the week starts on Saturday in Bangladesh.
const WEEK = [6, 0, 1, 2, 3, 4, 5];
const HOUR_OPTIONS = Array.from({ length: 18 }, (_, k) => `${String(k + 6).padStart(2, "0")}:00`); // 06:00 ... 23:00
type HoursState = Record<number, { on: boolean; start: string; end: string }>;
const hoursState = (list?: WorkingDay[]): HoursState => {
  const out: HoursState = {};
  for (const d of WEEK) {
    const h = list?.length ? list.find((x) => x.day === d) : { day: d, start: "09:00", end: "18:00" };
    out[d] = { on: !!h, start: h?.start || "09:00", end: h?.end || "18:00" };
  }
  return out;
};

type NoticeState = { kind: "info" | "success" | "error"; text: string } | null;

function ProviderDashboardContent() {
  const { t } = useLanguage();
  const { money } = useMoney();
  const i = useI18n();
  const [user, setUser] = useState<StoredUser | null>(null);
  const [profile, setProfile] = useState<ProviderProfile | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [earned, setEarned] = useState(0);
  const [pendingPayout, setPendingPayout] = useState(0);
  const [connect, setConnect] = useState<ConnectStatus | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [billingLoading, setBillingLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showSetup, setShowSetup] = useState(false);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [businessName, setBusinessName] = useState("");
  const [activeServices, setActiveServices] = useState<number | null>(null);
  const [experience, setExperience] = useState("");
  const [serviceArea, setServiceArea] = useState("");
  const [availability, setAvailability] = useState(true);
  const [hours, setHours] = useState<HoursState>(() => hoursState());
  const verifiedSession = useRef<string | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();

  const applyProfile = (data: ProviderProfile) => {
    setProfile(data);
    setBusinessName(data.businessName || "");
    setExperience(data.experience || "");
    setServiceArea(data.serviceArea || "");
    setAvailability(data.availability !== false);
    setHours(hoursState(data.workingHours));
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
      ]);
      applyProfile(me);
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

  // Any paid plan (Pro, Business, ...).
  const isPro = !!profile?.plan && profile.plan !== "free";
  const planLabel = profile?.plan === "business" ? t.svc.businessPlan : isPro ? t.flow.proPlan : t.flow.freePlan;
  const noServices = activeServices === 0;
  const onServicesChange = useCallback((ent: Entitlement) => setActiveServices(ent.activeCount), []);

  const saveProfile = async () => {
    if (!businessName.trim()) { setNotice({ kind: "error", text: t.ui.enterBusinessName }); return; }
    setProfileLoading(true);
    try {
      const data = await apiFetch<ProviderProfile>("/api/providers/me", {
        method: "PATCH",
        body: {
          businessName,
          experience,
          serviceArea,
          availability,
          workingHours: WEEK.filter((d) => hours[d]!.on).map((d) => ({ day: d, start: hours[d]!.start, end: hours[d]!.end })),
        },
      });
      applyProfile(data);
      setShowSetup(false);
      setNotice({ kind: "success", text: t.ui.profileUpdated });
    } catch (e) {
      const err = e as ApiError;
      setNotice({ kind: "error", text: err.message });
    } finally {
      setProfileLoading(false);
    }
  };

  // A provider who can't do a paid job cancels it; the customer is refunded in full.
  const cancelPaidJob = (bookingId: string) => {
    if (confirm(t.book.providerCancelPrompt)) updateStatus(bookingId, "Cancelled");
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
      if (!isPro) {
        router.push("/pricing");
        return;
      }
      const data = await apiFetch<{ url: string }>("/api/payments/billing-portal", { method: "POST" });
      window.location.assign(data.url);
    } catch (e) {
      const err = e as ApiError;
      setNotice({ kind: "error", text: err.message });
      setBillingLoading(false);
    }
  };

  if (loading || !user) return <DashboardLoading label={t.common.loading} />;

  const pendingBookings = bookings.filter((b) => b.status === "Pending");
  const activeBookings = bookings.filter((b) => ["Accepted", "Paid", "On the Way", "In Progress", "Awaiting Confirmation", "Disputed"].includes(b.status));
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
            <RowButton variant="ghost" disabled={busy} onClick={() => cancelPaidJob(b._id)}>
              <X className="h-4 w-4" /> {t.book.cantDoIt}
            </RowButton>
          </>
        );
      case "On the Way":
        return (
          <>
            <RowButton disabled={busy} onClick={() => updateStatus(b._id, "In Progress")}>
              <Play className="h-4 w-4" /> {label(t.flow.startJob)}
            </RowButton>
            <RowButton variant="ghost" disabled={busy} onClick={() => cancelPaidJob(b._id)}>
              <X className="h-4 w-4" /> {t.book.cantDoIt}
            </RowButton>
          </>
        );
      case "In Progress":
        return (
          <RowButton variant="success" disabled={busy} onClick={() => updateStatus(b._id, "Awaiting Confirmation")}>
            <CheckCircle2 className="h-4 w-4" /> {label(t.book.markDone)}
          </RowButton>
        );
      case "Awaiting Confirmation":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-lime-50 px-3 py-2 text-xs font-medium text-lime-800 dark:bg-lime-500/10 dark:text-lime-200">
            <Hourglass className="h-3.5 w-3.5" /> {t.book.waitingConfirm}
          </span>
        );
      default:
        return null;
    }
  };

  const jobRow = (booking: Booking, actions: React.ReactNode) => (
    <li key={booking._id} className="p-5 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
      <div className="flex items-start gap-4">
        {booking.listing?.images?.[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={booking.listing.images[0]} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
        ) : (
          <Tile>{booking.category?.icon || booking.service?.image || "🛠️"}</Tile>
        )}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-slate-900 dark:text-white">{booking.snapshot?.title || i.serviceName(booking.service?.name) || "Home Service"}</h3>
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
          {booking.paidAt && (
            <Link href={`/bookings/${booking._id}/receipt`} className="inline-block pt-1 text-xs font-medium text-teal-700 hover:underline dark:text-teal-300">
              {t.ext.receipt} →
            </Link>
          )}
          {booking.status === "Disputed" && <DisputeDetails bookingId={booking._id} viewer="provider" />}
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
              {isPro && <Crown className="h-3.5 w-3.5" />} {planLabel}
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
            {profile?.approvalStatus === "approved" && (
              <BannerButton variant="secondary" onClick={() => router.push(`/providers/${profile._id}`)}>
                <Eye className="h-4 w-4" /> {t.pub.viewProfile}
              </BannerButton>
            )}
            <BannerButton onClick={() => setShowSetup(!showSetup)}>
              {showSetup ? <X className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
              {showSetup ? t.ui.close : t.ui.editProfile}
            </BannerButton>
          </>
        }
      />

      {notice && <Notice kind={notice.kind} text={notice.text} onClose={() => setNotice(null)} />}

      {profile && profile.approvalStatus && profile.approvalStatus !== "approved" && (
        <ApprovalCard providerId={profile._id} approval={profile} onChange={(a) => setProfile({ ...profile, ...a })} />
      )}

      {showSetup && (
        <Panel
          icon={Settings2}
          title={t.ui.editProfileTitle}
          subtitle={
            t.ui.editProfileText
          }
        >
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-1.5">
                <span className={labelCls}>{t.ui.businessName}</span>
                <input className={inputCls} placeholder={t.ui.businessNamePlaceholder} value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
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

            <div className="space-y-2">
              <p className={labelCls}>{t.book.workingHours}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.book.workingHoursHint}</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {WEEK.map((d) => {
                  const h = hours[d]!;
                  const set = (patch: Partial<HoursState[number]>) => setHours((prev) => ({ ...prev, [d]: { ...prev[d]!, ...patch } }));
                  return (
                    <div key={d} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 ring-1 ring-slate-200 dark:bg-slate-800/60 dark:ring-slate-700">
                      <label className="flex w-24 shrink-0 cursor-pointer items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                        <input type="checkbox" checked={h.on} onChange={(e) => set({ on: e.target.checked })} className="h-4 w-4 accent-teal-600" />
                        {t.book.days[d]}
                      </label>
                      {h.on ? (
                        <div className="flex items-center gap-1.5 text-sm">
                          <select aria-label={`${t.book.days[d]} start`} value={h.start} onChange={(e) => set({ start: e.target.value })} className="rounded-md border border-slate-200 bg-white px-1.5 py-1 dark:border-slate-700 dark:bg-slate-900">
                            {HOUR_OPTIONS.slice(0, -1).map((o) => <option key={o} value={o}>{i.num(o)}</option>)}
                          </select>
                          <span className="text-slate-400">{t.book.to}</span>
                          <select aria-label={`${t.book.days[d]} end`} value={h.end} onChange={(e) => set({ end: e.target.value })} className="rounded-md border border-slate-200 bg-white px-1.5 py-1 dark:border-slate-700 dark:bg-slate-900">
                            {HOUR_OPTIONS.filter((o) => o > h.start).map((o) => <option key={o} value={o}>{i.num(o)}</option>)}
                          </select>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">{t.book.dayOff}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <label className="flex w-fit cursor-pointer items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800/60 dark:text-slate-200 dark:ring-slate-700">
              <input type="checkbox" checked={availability} onChange={(e) => setAvailability(e.target.checked)} className="h-4 w-4 accent-teal-600" />
              {t.flow.acceptingJobs}
            </label>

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

      <MyServices defaultArea={profile?.serviceArea} onChange={onServicesChange} />

      {profile?.approvalStatus === "approved" && <Insights />}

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
              text={noServices ? t.ui.completeToAppear : undefined}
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
                      {r.customerName} · {i.date(r.createdAt)}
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
