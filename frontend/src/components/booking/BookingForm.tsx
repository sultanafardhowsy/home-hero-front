"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLanguage } from "@/components/language-provider";
import { useI18n } from "@/lib/i18n";
import { ApiError, apiFetch, BookingPolicy, Slot, StoredUser } from "@/lib/api";

// The signed-in user from localStorage (none while rendering on the server).
const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};
const readUser = () => localStorage.getItem("user");
const parseUser = (raw: string | null): StoredUser | null => {
  try {
    return raw ? (JSON.parse(raw) as StoredUser) : null;
  } catch {
    return null;
  }
};

const todayString = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

/**
 * Date, free time slots, address and notes for booking one provider service.
 * Used in the booking window on /services and on each service's own page.
 */
export default function BookingForm({ listingId, onBooked }: { listingId: string; onBooked?: () => void }) {
  const { t } = useLanguage();
  const i = useI18n();
  const router = useRouter();
  const user = parseUser(useSyncExternalStore(subscribe, readUser, () => null));
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [policy, setPolicy] = useState<BookingPolicy | null>(null);
  // Slots are tagged with the listing/date/version they were loaded for.
  const [slotData, setSlotData] = useState<{ key: string; slots: Slot[] } | null>(null);
  const [slotsVersion, setSlotsVersion] = useState(0);

  useEffect(() => {
    apiFetch<BookingPolicy>("/api/bookings/policy", { auth: false }).then(setPolicy).catch(() => undefined);
  }, []);

  const slotKey = date ? `${listingId}|${date}|${slotsVersion}` : null;
  const slots = slotData && slotData.key === slotKey ? slotData.slots : null;
  const slotsLoading = !!slotKey && !slots;
  useEffect(() => {
    if (!slotKey) return; // the picker shows a hint until a date is chosen
    apiFetch<{ slots: Slot[] }>(`/api/listings/${listingId}/slots?date=${date}`, { auth: false })
      .then((data) => setSlotData({ key: slotKey, slots: data.slots || [] }))
      .catch(() => setSlotData({ key: slotKey, slots: [] }));
  }, [slotKey, listingId, date]);

  const submit = async () => {
    if (!user) {
      router.push("/login");
      return;
    }
    if (!date || !time || !address.trim()) {
      setError(t.flow.fillAll);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      // The price is set by the server from the provider's service.
      await apiFetch("/api/bookings", {
        method: "POST",
        body: { listingId, date, time, address, notes: notes.trim() || undefined },
      });
      alert(t.flow.requestSent);
      onBooked?.();
      router.push("/dashboard/customer");
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 401) {
        router.push("/login");
        return;
      }
      if (err.code === "SLOT_UNAVAILABLE") {
        // Someone took the time first: show the up-to-date free times.
        setError(t.book.slotTaken);
        setTime("");
        setSlotsVersion((v) => v + 1);
        return;
      }
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const canBook = !user || user.role === "customer";

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor={`date-${listingId}`}>{t.servicesExtra.date}</Label>
        <Input
          id={`date-${listingId}`}
          type="date"
          min={todayString()}
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            setTime("");
          }}
        />
      </div>
      <div className="space-y-2">
        <Label>{t.book.chooseTime}</Label>
        {!date ? (
          <p className="text-sm text-slate-500">{t.book.pickDateFirst}</p>
        ) : slotsLoading ? (
          <p className="text-sm text-slate-500">{t.book.loadingSlots}</p>
        ) : !slots || !slots.some((s) => s.available) ? (
          <p className="text-sm text-slate-500">{t.book.noSlots}</p>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" role="radiogroup" aria-label={t.book.chooseTime}>
            {slots.map((s) => (
              <button
                key={s.time}
                type="button"
                role="radio"
                aria-checked={time === s.time}
                disabled={!s.available}
                onClick={() => setTime(s.time)}
                className={`rounded-lg border px-2 py-2 text-sm font-medium transition-colors ${
                  time === s.time
                    ? "border-teal-600 bg-teal-600 text-white"
                    : s.available
                      ? "border-slate-200 bg-white text-slate-700 hover:border-teal-400 hover:bg-teal-50"
                      : "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300 line-through"
                }`}
              >
                {i.num(s.time)}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor={`address-${listingId}`}>{t.servicesExtra.serviceAddress}</Label>
        <Input id={`address-${listingId}`} placeholder={t.ui.addressPlaceholder} value={address} onChange={(e) => setAddress(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`notes-${listingId}`}>{t.flow.notes}</Label>
        <Input id={`notes-${listingId}`} placeholder={t.flow.notesPlaceholder} value={notes} maxLength={1000} onChange={(e) => setNotes(e.target.value)} />
      </div>
      {policy && (
        <p className="text-xs text-slate-500">
          {t.book.policyNote.replace("{hours}", i.num(policy.freeCancelHours)).replace("{percent}", i.num(policy.lateCancelRefundPercent))}
        </p>
      )}
      {error && <p className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-600">{error}</p>}

      {!canBook ? (
        <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{t.pub.onlyCustomersBook}</p>
      ) : !user ? (
        <Link href="/login" className="block">
          <Button className="w-full bg-teal-600 font-semibold text-white hover:bg-teal-700">{t.pub.loginToBook}</Button>
        </Link>
      ) : (
        <Button onClick={submit} disabled={saving} className="w-full bg-teal-600 font-semibold text-white hover:bg-teal-700">
          {saving ? t.servicesExtra.confirming : t.servicesExtra.confirmBooking}
        </Button>
      )}
      <p className="text-center text-xs text-slate-500">{t.flow.payAfterAccept}</p>
    </div>
  );
}
