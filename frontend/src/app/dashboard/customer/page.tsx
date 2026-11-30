"use client";

import { useEffect, useRef, useState, Suspense, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/language-provider";
import { REALTIME_ENABLED, ApiError, apiFetch, getStoredUser, StoredUser, BookingStatus, STATUS_STYLES } from "@/lib/api";

interface Booking {
  _id: string;
  date: string;
  time: string;
  address: string;
  price: number;
  status: BookingStatus;
  cancelledBy?: string;
  refundedAt?: string;
  reviewed?: boolean;
  service?: { name: string; image?: string };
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
    <div className="rounded-md border bg-slate-50 p-3 space-y-2">
      <div className="flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onClick={() => setRating(n)}
            className={`text-2xl leading-none ${n <= rating ? "text-amber-400" : "text-slate-300 hover:text-amber-200"}`}
          >
            ★
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={1000}
        rows={2}
        placeholder={t.flow.reviewPlaceholder}
        className="w-full rounded-md border bg-white p-2 text-sm"
      />
      <Button size="sm" onClick={submit} disabled={!rating || saving}>
        {saving ? t.common.processing : t.flow.submitReview}
      </Button>
    </div>
  );
}

type Notice = { kind: "info" | "success" | "error"; text: string } | null;

function DashboardContent() {
  const { t } = useLanguage();
  const [user, setUser] = useState<StoredUser | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [totalSpent, setTotalSpent] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const verifiedSession = useRef<string | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();

  const loadData = useCallback(async () => {
    try {
      const [list, payments] = await Promise.all([
        apiFetch<Booking[]>("/api/bookings"),
        apiFetch<{ totals: { spent?: number } }>("/api/payments/me"),
      ]);
      setBookings(Array.isArray(list) ? list : []);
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

  const handleCancel = async (bookingId: string) => {
    if (!confirm(t.flow.confirmCancel)) return;
    setBusyId(bookingId);
    try {
      await apiFetch(`/api/bookings/${bookingId}/status`, { method: "PATCH", body: { status: "Cancelled" } });
      await loadData();
    } catch (e) {
      const err = e as ApiError;
      setNotice({ kind: "error", text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  if (loading || !user) {
    return (
      <div className="p-8 space-y-8 flex-1 bg-slate-50 flex items-center justify-center">
        <p className="text-muted-foreground animate-pulse">{t.common.loading}</p>
      </div>
    );
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const isUpcoming = (b: Booking) => {
    const d = new Date(b.date);
    d.setHours(0, 0, 0, 0);
    return d >= today && !["Completed", "Cancelled"].includes(b.status);
  };
  const upcomingBookings = bookings.filter(isUpcoming);
  const pastBookings = bookings.filter((b) => !isUpcoming(b));

  const getInitials = (name: string) =>
    name.split(" ").map((n) => n[0]).join("").substring(0, 2).toUpperCase();

  const noticeStyles = {
    info: "bg-blue-50 border-blue-200 text-blue-800",
    success: "bg-green-50 border-green-200 text-green-800",
    error: "bg-red-50 border-red-200 text-red-800",
  };

  return (
    <div className="p-8 space-y-8 flex-1 bg-slate-50">
      <div className="flex items-center space-x-4">
        <Avatar className="h-16 w-16">
          <AvatarFallback className="bg-primary text-primary-foreground text-xl">
            {getInitials(user.name)}
          </AvatarFallback>
        </Avatar>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t.customerDash.welcome}, {user.name.split(" ")[0]}!</h1>
          <p className="text-muted-foreground">{t.customerDash.subtitle}</p>
        </div>
      </div>

      {notice && (
        <div className={`rounded-lg border p-4 text-sm flex justify-between items-start gap-4 ${noticeStyles[notice.kind]}`}>
          <span>{notice.text}</span>
          <button type="button" className="opacity-60 hover:opacity-100" onClick={() => setNotice(null)} aria-label="Dismiss">✕</button>
        </div>
      )}

      <Separator />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">{t.customerDash.upcoming}</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{upcomingBookings.length}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">{t.customerDash.past}</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{pastBookings.length}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">{t.flow.totalSpent}</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">${totalSpent.toFixed(2)}</div></CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t.flow.myBookings}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {bookings.length === 0 ? (
              <div className="text-center py-6 space-y-3">
                <p className="text-sm text-muted-foreground">{t.customerDash.noBookings}</p>
                <Link href="/services"><Button size="sm">{t.common.bookNow}</Button></Link>
              </div>
            ) : (
              bookings.map((booking, i) => (
                <div key={booking._id} className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                    <div className="space-y-1">
                      <p className="text-sm font-medium">
                        {booking.service?.image ? `${booking.service.image} ` : ""}
                        {booking.service?.name || "Home Service"}
                        <span className="text-muted-foreground font-normal ml-1">
                          {t.customerDash.with} {booking.provider?.businessName || "Provider"}
                        </span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(booking.date).toLocaleDateString()} · {booking.time} · ${booking.price}
                      </p>
                      <Badge variant="outline" className={STATUS_STYLES[booking.status]}>
                        {t.flow.status[booking.status] || booking.status}
                      </Badge>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      {booking.status === "Accepted" && (
                        <Button size="sm" onClick={() => handlePayment(booking._id)} disabled={busyId !== null}>
                          {busyId === booking._id ? t.common.processing : `${t.common.payNow} $${booking.price}`}
                        </Button>
                      )}
                      {["Pending", "Accepted"].includes(booking.status) && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-600 border-red-200 hover:bg-red-50"
                          onClick={() => handleCancel(booking._id)}
                          disabled={busyId !== null}
                        >
                          {t.flow.cancelBooking}
                        </Button>
                      )}
                      {booking.status === "Completed" && !booking.reviewed && reviewingId !== booking._id && (
                        <Button size="sm" variant="outline" onClick={() => setReviewingId(booking._id)}>
                          ★ {t.flow.leaveReview}
                        </Button>
                      )}
                      {booking.status === "Completed" && booking.reviewed && (
                        <span className="text-xs text-muted-foreground self-center">✓ {t.flow.reviewed}</span>
                      )}
                      {REALTIME_ENABLED && ["Accepted", "Paid", "On the Way", "In Progress"].includes(booking.status) && (
                        <Link href={`/chat?bookingId=${booking._id}`}>
                          <Button size="sm" variant="ghost">💬 {t.flow.chat}</Button>
                        </Link>
                      )}
                    </div>
                  </div>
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
                  {i < bookings.length - 1 && <Separator />}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t.customerDash.recommended}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Link href="/services" className="flex items-center space-x-4 hover:opacity-80">
              <Avatar>
                <AvatarFallback className="bg-blue-100 text-blue-600">⚡</AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium">Electrical Inspection</p>
                <p className="text-xs text-muted-foreground">Keep your home safe.</p>
              </div>
            </Link>
            <Link href="/services" className="flex items-center space-x-4 hover:opacity-80">
              <Avatar>
                <AvatarFallback className="bg-emerald-100 text-emerald-600">🌿</AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium">Lawn Mowing</p>
                <p className="text-xs text-muted-foreground">Top rated professionals.</p>
              </div>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function CustomerDashboard() {
  return (
    <Suspense fallback={<div className="p-8">Loading dashboard...</div>}>
      <DashboardContent />
    </Suspense>
  );
}
