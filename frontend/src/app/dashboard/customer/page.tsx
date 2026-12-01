"use client";

import { useEffect, useRef, useState, Suspense, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  CalendarClock, CalendarDays, CheckCircle2, ClipboardList, Clock, CreditCard, MapPin,
  Heart, MessageCircle, Search, Sparkles, Star, Wallet,
} from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useMoney } from "@/lib/money";
import { useI18n } from "@/lib/i18n";
import {
  REALTIME_ENABLED, ApiError, apiFetch, getStoredUser, StoredUser, BookingStatus, BookingPolicy, CancellationQuote, PaymentStatus, Listing,
} from "@/lib/api";
import { DisputeDetails, ReportProblemForm } from "@/components/booking/Dispute";
import ListingCard from "@/components/listing/ListingCard";
import {
  BannerButton, DashboardLoading, DashboardShell, EmptyState, HeroBanner, Meta, Notice, Panel,
  RowButton, StatCard, StatusPill, Tile, initialsOf,
} from "@/components/dashboard/ui";

interface Booking {
  _id: string;
  date: string;
  time: string;
  address: string;
  price: number;
  status: BookingStatus;
  cancelledBy?: string;
  refundedAt?: string;
  paymentStatus?: PaymentStatus;
  refundAmount?: number;
  startsAt?: string;
  workDoneAt?: string;
  autoConfirmed?: boolean;
  reviewed?: boolean;
  service?: { name: string; image?: string }; // bookings made before services were provider-owned
  snapshot?: { title?: string };
  category?: { icon?: string };
  listing?: { _id: string; images?: string[] };
  paidAt?: string;
  provider?: { businessName: string; rating?: number };
}

/** 1–5 star picker plus optional comment for a completed booking. */
function ReviewForm({ bookingId, onDone }: { bookingId: string; onDone: (msg: string, ok: boolean) => void }) {
  const { t } = useLanguage();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!rating) return;
    setSaving(true);
    try {
      await apiFetch(`/api/bookings/${bookingId}/review`, { method: "POST", body: { rating, comment: comment.trim() || undefined } });
      onDone(t.flow.thanksReview, true);
    } catch (e) {
      onDone((e as ApiError).message, false);
      setSaving(false);
    }
  };

  return (
    <div className="mt-4 rounded-xl bg-amber-50/60 p-4 ring-1 ring-amber-200 space-y-3 dark:bg-amber-500/5 dark:ring-amber-500/30">
      <div className="flex gap-1" role="radiogroup" aria-label={t.ui.rating}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onClick={() => setRating(n)}
            className="transition-transform hover:scale-110"
          >
            <Star className={`h-7 w-7 ${n <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300 dark:text-slate-600"}`} />
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={1000}
        rows={2}
        placeholder={t.flow.reviewPlaceholder}
        className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
      />
      <RowButton onClick={submit} disabled={!rating || saving}>
        {saving ? t.common.processing : t.flow.submitReview}
      </RowButton>
    </div>
  );
}

type NoticeState = { kind: "info" | "success" | "error"; text: string } | null;

function DashboardContent() {
  const { t } = useLanguage();
  const { money, usd, isTaka } = useMoney();
  const i = useI18n();
  const [user, setUser] = useState<StoredUser | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [totalSpent, setTotalSpent] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [saved, setSaved] = useState<Listing[]>([]);
  // When the bookings were last loaded; time-based buttons are worked out from this.
  const [loadedAt, setLoadedAt] = useState(0);
  const [policy, setPolicy] = useState<BookingPolicy | null>(null);
  const verifiedSession = useRef<string | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();

  const loadData = useCallback(async () => {
    try {
      const [list, payments, favorites] = await Promise.all([
        apiFetch<Booking[]>("/api/bookings"),
        apiFetch<{ totals: { spent?: number } }>("/api/payments/me"),
        apiFetch<Listing[]>("/api/favorites").catch(() => [] as Listing[]),
      ]);
      setSaved(Array.isArray(favorites) ? favorites : []);
      setBookings(Array.isArray(list) ? list : []);
      setLoadedAt(Date.now());
      setTotalSpent(payments?.totals?.spent || 0);
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 401) router.push("/login");
      else setNotice({ kind: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const stored = getStoredUser();
    if (!stored) {
      router.push("/login");
      return;
    }
    if (stored.role === "provider") {
      router.push("/dashboard/provider");
      return;
    }
    setUser(stored);
    loadData();
    apiFetch<BookingPolicy>("/api/bookings/policy", { auth: false }).then(setPolicy).catch(() => undefined);
  }, [router, loadData]);

  // Back from Stripe: ask the server to confirm the payment with Stripe.
  // The booking is marked Paid by the server, never by this page.
  useEffect(() => {
    if (!user) return;
    const sessionId = searchParams.get("session_id");
    const success = searchParams.get("success");
    const canceled = searchParams.get("canceled");

    if (canceled) {
      setNotice({ kind: "info", text: t.flow.paymentCanceled });
      router.replace("/dashboard/customer");
      return;
    }
    if (!success || !sessionId || verifiedSession.current === sessionId) return;
    verifiedSession.current = sessionId;

    setNotice({ kind: "info", text: t.flow.paymentConfirming });
    apiFetch<{ result?: { status?: string }; booking?: { status: string } }>("/api/payments/verify-session", {
      method: "POST",
      body: { sessionId },
    })
      .then((data) => {
        if (data.result?.status === "refunded") setNotice({ kind: "error", text: t.flow.paymentRefunded });
        else if (data.booking?.status && data.booking.status !== "Accepted")
          setNotice({ kind: "success", text: t.flow.paymentSuccess });
        else setNotice({ kind: "info", text: t.flow.paymentPending });
      })
      .catch((err) => setNotice({ kind: "error", text: err.message }))
      .finally(() => {
        loadData();
        router.replace("/dashboard/customer");
      });
  }, [searchParams, user, router, loadData, t]);

  const handlePayment = async (bookingId: string) => {
    setBusyId(bookingId);
    try {
      const data = await apiFetch<{ url: string }>("/api/payments/checkout-booking", {
        method: "POST",
        body: { bookingId },
      });
      window.location.assign(data.url); // Redirect to Stripe Checkout
    } catch (e) {
      const err = e as ApiError;
      setNotice({ kind: "error", text: err.message });
      setBusyId(null);
    }
  };

  const handleCancel = async (booking: Booking) => {
    setBusyId(booking._id);
    try {
      // After payment, show exactly what cancelling now would refund.
      let question = t.flow.confirmCancel;
      if (booking.status === "Paid") {
        const quote = await apiFetch<CancellationQuote>(`/api/bookings/${booking._id}/cancellation`);
        question = (quote.refundPercent >= 100 ? t.book.cancelPaidFull : t.book.cancelPaidPartial)
          .replace("{amount}", money(quote.refundAmount))
          .replace("{percent}", i.num(quote.refundPercent))
          .replace("{hours}", i.num(policy?.freeCancelHours ?? 24));
      }
      if (!confirm(question)) return;
      await apiFetch(`/api/bookings/${booking._id}/status`, { method: "PATCH", body: { status: "Cancelled" } });
      await loadData();
    } catch (e) {
      const err = e as ApiError;
      setNotice({ kind: "error", text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  // The provider marked the job done; the customer confirms it, then reviews.
  const handleConfirmDone = async (bookingId: string) => {
    if (!confirm(t.book.confirmDonePrompt)) return;
    setBusyId(bookingId);
    try {
      await apiFetch(`/api/bookings/${bookingId}/status`, { method: "PATCH", body: { status: "Completed" } });
      setNotice({ kind: "success", text: t.book.confirmedThanks });
      setReviewingId(bookingId);
      await loadData();
    } catch (e) {
      const err = e as ApiError;
      setNotice({ kind: "error", text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  // A problem can be reported when the job is marked done, or once the start time
  // has passed on a paid job (e.g. the provider didn't come).
  const canReport = (b: Booking) =>
    b.status === "Awaiting Confirmation" ||
    (["Paid", "On the Way", "In Progress"].includes(b.status) && !!b.startsAt && new Date(b.startsAt).getTime() <= loadedAt);

  const when = (d: Date) =>
    `${i.date(d)} ${i.num(d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }))}`;
  const freeCancelUntil = (b: Booking) =>
    b.startsAt && policy ? new Date(new Date(b.startsAt).getTime() - policy.freeCancelHours * 3_600_000) : null;
  const autoConfirmAt = (b: Booking) =>
    b.workDoneAt && policy ? new Date(new Date(b.workDoneAt).getTime() + policy.autoConfirmHours * 3_600_000) : null;

  if (loading || !user) return <DashboardLoading label={t.common.loading} />;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const isUpcoming = (b: Booking) => {
    const d = new Date(b.date);
    d.setHours(0, 0, 0, 0);
    return d >= today && !["Completed", "Cancelled"].includes(b.status);
  };
  const upcomingBookings = bookings.filter(isUpcoming);
  const pastBookings = bookings.filter((b) => !isUpcoming(b));
  const toPay = bookings.filter((b) => b.status === "Accepted");

  const suggestionStyle = [
    { emoji: "⚡", tone: "amber" as const },
    { emoji: "🌿", tone: "emerald" as const },
    { emoji: "🧹", tone: "sky" as const },
  ];
  const suggestions = t.ui.suggestions.map((s, idx) => ({ ...s, ...suggestionStyle[idx]! }));

  return (
    <DashboardShell>
      <HeroBanner
        initials={initialsOf(user.name)}
        eyebrow={t.flow.myBookings}
        title={`${t.customerDash.welcome}, ${user.name.split(" ")[0]}!`}
        subtitle={t.customerDash.subtitle}
        actions={
          <BannerButton onClick={() => router.push("/services")}>
            <Search className="h-4 w-4" /> {t.common.bookNow}
          </BannerButton>
        }
      />

      {notice && <Notice kind={notice.kind} text={notice.text} onClose={() => setNotice(null)} />}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard icon={CalendarClock} tone="teal" label={t.customerDash.upcoming} value={i.num(upcomingBookings.length)} />
        <StatCard icon={CreditCard} tone="amber" label={t.flow.status.Accepted} value={i.num(toPay.length)} />
        <StatCard icon={CheckCircle2} tone="emerald" label={t.customerDash.past} value={i.num(pastBookings.length)} />
        <StatCard icon={Wallet} tone="violet" label={t.flow.totalSpent} value={money(totalSpent)} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel icon={ClipboardList} title={t.flow.myBookings} className="lg:col-span-2" bodyClassName="p-0">
          {bookings.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title={t.customerDash.noBookings}
              action={
                <RowButton onClick={() => router.push("/services")}>
                  <Search className="h-4 w-4" /> {t.common.bookNow}
                </RowButton>
              }
            />
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {bookings.map((booking) => (
                <li key={booking._id} className="p-5 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    {booking.listing?.images?.[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={booking.listing.images[0]} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                    ) : (
                      <Tile>{booking.category?.icon || booking.service?.image || "🛠️"}</Tile>
                    )}
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-slate-900 dark:text-white">{booking.snapshot?.title || i.serviceName(booking.service?.name) || "Home Service"}</h3>
                        <StatusPill status={booking.status} label={t.flow.status[booking.status]} />
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-300">
                        {t.customerDash.with} <span className="font-medium">{booking.provider?.businessName || "Provider"}</span>
                      </p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        <Meta icon={CalendarDays}>{i.date(booking.date)}</Meta>
                        <Meta icon={Clock}>{i.num(booking.time)}</Meta>
                        {booking.address && <Meta icon={MapPin}>{booking.address}</Meta>}
                      </div>
                      {booking.status === "Paid" && (() => {
                        const until = freeCancelUntil(booking);
                        return until && until.getTime() > Date.now() ? (
                          <p className="text-xs text-emerald-700 dark:text-emerald-400">{t.book.freeCancelUntil.replace("{when}", when(until))}</p>
                        ) : null;
                      })()}
                      {booking.status === "Awaiting Confirmation" && autoConfirmAt(booking) && (
                        <p className="text-xs text-slate-500">{t.book.autoConfirmOn.replace("{when}", when(autoConfirmAt(booking)!))}</p>
                      )}
                      {booking.status === "Completed" && booking.autoConfirmed && (
                        <p className="text-xs text-slate-500">{t.book.autoConfirmed}</p>
                      )}
                    </div>
                    <div className="flex flex-row items-center gap-3 sm:flex-col sm:items-end">
                      <div className="text-right">
                        <p className="text-xl font-extrabold text-slate-900 dark:text-white">{money(booking.price)}</p>
                        {isTaka && <p className="text-[11px] text-slate-400">{usd(booking.price)}</p>}
                        {(booking.paymentStatus === "refunded" || booking.paymentStatus === "partially_refunded") && (booking.refundAmount ?? 0) > 0 && (
                          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            {(booking.paymentStatus === "refunded" ? t.book.refunded : t.book.partiallyRefunded).replace("{amount}", money(booking.refundAmount!))}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2 sm:justify-end">
                        {booking.status === "Accepted" && (
                          <RowButton onClick={() => handlePayment(booking._id)} disabled={busyId !== null}>
                            <CreditCard className="h-4 w-4" />
                            {busyId === booking._id ? t.common.processing : t.common.payNow}
                          </RowButton>
                        )}
                        {canReport(booking) && reportingId !== booking._id && (
                          <RowButton variant="ghost" onClick={() => setReportingId(booking._id)} disabled={busyId !== null}>
                            {t.adm.reportProblem}
                          </RowButton>
                        )}
                        {booking.status === "Awaiting Confirmation" && (
                          <RowButton variant="success" onClick={() => handleConfirmDone(booking._id)} disabled={busyId !== null}>
                            <CheckCircle2 className="h-4 w-4" />
                            {busyId === booking._id ? t.common.processing : t.book.confirmDone}
                          </RowButton>
                        )}
                        {["Pending", "Accepted", "Paid"].includes(booking.status) && (
                          <RowButton variant="danger" onClick={() => handleCancel(booking)} disabled={busyId !== null}>
                            {t.flow.cancelBooking}
                          </RowButton>
                        )}
                        {booking.status === "Completed" && booking.listing?._id && (
                          <Link href={`/services/${booking.listing._id}`}>
                            <RowButton variant="outline">{t.ext.bookAgain}</RowButton>
                          </Link>
                        )}
                        {booking.paidAt && (
                          <Link href={`/bookings/${booking._id}/receipt`}>
                            <RowButton variant="ghost">{t.ext.receipt}</RowButton>
                          </Link>
                        )}
                        {booking.status === "Completed" && !booking.reviewed && reviewingId !== booking._id && (
                          <RowButton variant="outline" onClick={() => setReviewingId(booking._id)}>
                            <Star className="h-4 w-4 text-amber-500" /> {t.flow.leaveReview}
                          </RowButton>
                        )}
                        {booking.status === "Completed" && booking.reviewed && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" /> {t.flow.reviewed}
                          </span>
                        )}
                        {REALTIME_ENABLED && ["Accepted", "Paid", "On the Way", "In Progress", "Awaiting Confirmation", "Disputed"].includes(booking.status) && (
                          <Link href={`/chat?bookingId=${booking._id}`}>
                            <RowButton variant="ghost">
                              <MessageCircle className="h-4 w-4" /> {t.flow.chat}
                            </RowButton>
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                  {booking.status === "Disputed" && <DisputeDetails bookingId={booking._id} viewer="customer" />}
                  {reportingId === booking._id && (
                    <ReportProblemForm
                      bookingId={booking._id}
                      onCancel={() => setReportingId(null)}
                      onDone={() => {
                        setReportingId(null);
                        setNotice({ kind: "success", text: t.adm.reportSent });
                        loadData();
                      }}
                    />
                  )}
                  {reviewingId === booking._id && (
                    <ReviewForm
                      bookingId={booking._id}
                      onDone={(text, ok) => {
                        setNotice({ kind: ok ? "success" : "error", text });
                        if (ok) {
                          setReviewingId(null);
                          loadData();
                        }
                      }}
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel icon={Heart} tone="rose" title={t.ext.savedTitle} subtitle={saved.length ? i.num(saved.length) : undefined} className="lg:col-span-3">
          {saved.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.ext.noSaved}</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {saved.map((l) => (
                <ListingCard
                  key={l._id}
                  listing={l}
                  onFavoriteChange={(isSaved) => {
                    if (!isSaved) setSaved((list) => list.filter((x) => x._id !== l._id));
                  }}
                />
              ))}
            </div>
          )}
        </Panel>

        <Panel icon={Sparkles} tone="amber" title={t.customerDash.recommended}>
          <div className="space-y-3">
            {suggestions.map((sug) => (
              <Link
                key={sug.name}
                href="/services"
                className="group flex items-center gap-4 rounded-xl p-3 ring-1 ring-slate-100 transition-all hover:bg-teal-50/60 hover:ring-teal-200 dark:ring-slate-800 dark:hover:bg-teal-500/10 dark:hover:ring-teal-500/30"
              >
                <Tile tone={sug.tone}>{sug.emoji}</Tile>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{sug.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{sug.text}</p>
                </div>
                <span className="text-teal-600 transition-transform group-hover:translate-x-1 dark:text-teal-300">→</span>
              </Link>
            ))}
          </div>
        </Panel>
      </div>
    </DashboardShell>
  );
}

export default function CustomerDashboard() {
  const { t } = useLanguage();
  return (
    <Suspense fallback={<DashboardLoading label={t.ui.loadingDashboard} />}>
      <DashboardContent />
    </Suspense>
  );
}
