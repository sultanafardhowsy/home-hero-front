"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLanguage } from "@/components/language-provider";
import { useMoney } from "@/lib/money";
import { useI18n } from "@/lib/i18n";
import { ApiError, apiFetch, getStoredUser, StoredUser, Category, Listing, ListingProvider, Slot, BookingPolicy } from "@/lib/api";

const todayString = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

export default function ServicesPage() {
  const { t } = useLanguage();
  const { money } = useMoney();
  const i = useI18n();
  const [user, setUser] = useState<StoredUser | null>(null);
  const [services, setServices] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Booking Modal State
  const [selectedService, setSelectedService] = useState<Category | null>(null);
  const [providers, setProviders] = useState<Listing[]>([]); // the providers' own services in this category
  const [loadingProviders, setLoadingProviders] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<Listing | null>(null);

  // Booking Form State
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  // Free one-hour slots for the chosen provider and date.
  // Results are tagged with the provider/date/version they were loaded for.
  const [slotData, setSlotData] = useState<{ key: string; slots: Slot[] } | null>(null);
  const [slotsVersion, setSlotsVersion] = useState(0);
  const [policy, setPolicy] = useState<BookingPolicy | null>(null);

  // Add Service Modal State (admins only)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newServiceName, setNewServiceName] = useState("");
  const [newServiceCategory, setNewServiceCategory] = useState("");
  const [newServiceDescription, setNewServiceDescription] = useState("");
  const [newServiceImage, setNewServiceImage] = useState("🛠️");
  const [addLoading, setAddLoading] = useState(false);

  const router = useRouter();
  const isAdmin = user?.role === "admin";

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newServiceName || !newServiceCategory || !newServiceDescription) return;

    setAddLoading(true);
    try {
      await apiFetch("/api/categories", {
        method: "POST",
        body: {
          key: newServiceCategory,
          name: newServiceName,
          description: newServiceDescription,
          icon: newServiceImage || "🛠️",
        },
      });
      setIsAddModalOpen(false);
      setNewServiceName("");
      setNewServiceCategory("");
      setNewServiceDescription("");
      setNewServiceImage("🛠️");
      fetchServices();
    } catch (e) {
      const err = e as ApiError;
      alert(err.message);
    } finally {
      setAddLoading(false);
    }
  };

  const fetchServices = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<Category[]>("/api/categories", { auth: false });
      setServices(Array.isArray(data) ? data : []);
    } catch (e) {
      const err = e as ApiError;
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setUser(getStoredUser());
    fetchServices();
    apiFetch<BookingPolicy>("/api/bookings/policy", { auth: false }).then(setPolicy).catch(() => undefined);
  }, []);

  const listingId = selectedProvider?._id;
  const slotKey = listingId && date ? `${listingId}|${date}|${slotsVersion}` : null;
  const slots = slotData && slotData.key === slotKey ? slotData.slots : null;
  const slotsLoading = !!slotKey && !slots;
  useEffect(() => {
    if (!slotKey || !listingId) return; // the picker shows a hint until both are chosen
    apiFetch<{ slots: Slot[] }>(`/api/listings/${listingId}/slots?date=${date}`, { auth: false })
      .then((data) => setSlotData({ key: slotKey, slots: data.slots || [] }))
      .catch(() => setSlotData({ key: slotKey, slots: [] }));
  }, [slotKey, listingId, date]);

  const openBookingModal = async (service: Category) => {
    const current = getStoredUser();
    if (!current) {
      router.push("/login");
      return;
    }
    if (current.role !== "customer") {
      alert(t.ui.onlyCustomers);
      return;
    }

    setSelectedService(service);
    setBookingError(null);
    setLoadingProviders(true);
    try {
      // Only providers who actually offer this service can be booked for it.
      const data = await apiFetch<{ listings: Listing[] }>(`/api/listings?category=${service._id}&sort=rating&limit=50`, { auth: false });
      setProviders(data.listings || []);
    } catch (err) {
      console.error("Failed to load providers:", err);
      setProviders([]);
    } finally {
      setLoadingProviders(false);
    }
  };

  const submitBooking = async () => {
    if (!selectedService) return;
    if (!selectedProvider || !date || !time || !address.trim()) {
      setBookingError(t.flow.fillAll);
      return;
    }

    setBookingLoading(true);
    setBookingError(null);
    try {
      // The price is set by the server from the provider's rate.
      await apiFetch("/api/bookings", {
        method: "POST",
        body: {
          listingId: selectedProvider._id,
          date,
          time,
          address,
          notes: notes.trim() || undefined,
        },
      });
      alert(t.flow.requestSent);
      closeModal();
      router.push("/dashboard/customer");
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 401) {
        router.push("/login");
        return;
      }
      if (err.code === "SLOT_UNAVAILABLE") {
        // Someone took the time first: show the up-to-date free times.
        setBookingError(t.book.slotTaken);
        setTime("");
        setSlotsVersion((v) => v + 1);
        return;
      }
      setBookingError(err.message);
    } finally {
      setBookingLoading(false);
    }
  };

  const closeModal = () => {
    setSelectedService(null);
    setSelectedProvider(null);
    setProviders([]);
    setDate("");
    setTime("");
    setAddress("");
    setNotes("");
    setBookingError(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-8 relative">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900">{t.services.title}</h1>
            <p className="mt-2 text-lg text-slate-600">{t.services.subtitle}</p>
          </div>
          {isAdmin && (
            <Button
              className="bg-teal-600 hover:bg-teal-700 text-white font-semibold shadow-md shrink-0 self-start sm:self-auto"
              onClick={() => setIsAddModalOpen(true)}
            >
              {t.services.addNew}
            </Button>
          )}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <p className="font-semibold">{t.ui.connectionError}</p>
              <p className="text-sm">{error}</p>
            </div>
            <Button variant="outline" className="border-red-300 text-red-700 hover:bg-red-100 shrink-0" onClick={fetchServices}>
              {t.ui.retryConnection}
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="flex flex-col">
                  <CardHeader className="text-center pb-2 items-center">
                    <Skeleton className="h-16 w-16 rounded-full mb-4" />
                    <Skeleton className="h-6 w-3/4" />
                  </CardHeader>
                  <CardContent className="flex flex-col items-center space-y-2">
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-5 w-1/3" />
                  </CardContent>
                  <CardFooter>
                    <Skeleton className="h-10 w-full" />
                  </CardFooter>
                </Card>
              ))
            : services.map((service) => (
                // Same look as the homepage's "Popular Services" cards.
                <div
                  key={service._id}
                  className="group flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm transition-all hover:border-teal-200 hover:shadow-xl"
                >
                  <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-teal-50 text-4xl shadow-sm transition-colors group-hover:bg-teal-600">
                    {service.icon}
                  </div>
                  <h3 className="mb-2 text-2xl font-bold text-slate-900">{i.categoryName(service)}</h3>
                  <span className="mb-3 rounded-full bg-teal-50 px-3 py-0.5 text-xs font-medium text-teal-700">{i.num(service.listingCount || 0)} {service.listingCount === 1 ? t.svc.serviceOne : t.svc.services}</span>
                  <p className="mb-6 line-clamp-2 text-slate-600">{i.categoryDescription(service)}</p>
                  <button
                    type="button"
                    onClick={() => openBookingModal(service)}
                    className="mt-auto rounded-lg px-4 py-2 font-semibold text-teal-600 transition-colors hover:bg-teal-50 group-hover:bg-teal-50"
                  >
                    {t.services.bookNow} &rarr;
                  </button>
                </div>
              ))}
        </div>
      </div>

      {/* Booking Modal Overlay */}
      {selectedService && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <CardTitle>{t.services.bookNow}: {i.categoryName(selectedService)}</CardTitle>
              <p className="text-sm text-muted-foreground">{t.flow.payAfterAccept}</p>
            </CardHeader>
            <CardContent className="space-y-6">

              <div className="space-y-3">
                <Label className="text-base font-semibold">{t.servicesExtra.selectProviderLabel}</Label>
                {loadingProviders ? (
                  <p className="text-sm text-slate-500">{t.servicesExtra.findingProviders}</p>
                ) : providers.length === 0 ? (
                  <p className="text-sm text-slate-500">{t.svc.noListings}</p>
                ) : (
                  <div className="grid gap-3">
                    {providers.map((l) => {
                      const p = l.provider as ListingProvider;
                      return (
                        <button
                          type="button"
                          key={l._id}
                          onClick={() => setSelectedProvider(l)}
                          className={`p-3 border rounded-xl text-left transition-colors flex gap-3 items-center ${selectedProvider?._id === l._id ? 'border-teal-600 bg-teal-50' : 'bg-white hover:border-slate-300'}`}
                        >
                          {l.images[0] ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={l.images[0]} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
                          ) : (
                            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-2xl">{l.category?.icon || "🛠️"}</div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-slate-900 truncate">{l.title}</p>
                            <p className="text-sm text-slate-600 flex flex-wrap items-center gap-1.5">
                              {p.businessName}
                              {p.plan && p.plan !== "free" && <Badge className="bg-amber-100 text-amber-800 border-amber-200">PRO</Badge>}
                              {p.verified && <Badge className="bg-teal-100 text-teal-800 border-teal-200">✓ {t.flow.verified}</Badge>}
                            </p>
                            <p className="text-xs text-slate-500">
                              ⭐ {i.num((p.rating || 0).toFixed(1))}{p.reviewCount ? ` (${i.num(p.reviewCount)} ${t.flow.reviews})` : ""}
                              {(l.serviceArea || p.serviceArea) && ` · 📍 ${l.serviceArea || p.serviceArea}`}
                            </p>
                          </div>
                          <div className="text-right font-bold text-slate-900 whitespace-nowrap">
                            {money(l.price)}
                            <span className="block text-xs font-normal text-slate-500">{l.priceUnit === "job" ? t.svc.perJob : t.svc.perHour}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {selectedProvider && (
                <div className="space-y-4 animate-in fade-in slide-in-from-top-4">
                  <Label className="text-base font-semibold">{t.servicesExtra.bookingDetailsLabel}</Label>
                  <div className="space-y-2">
                    <Label htmlFor="date">{t.servicesExtra.date}</Label>
                    <Input id="date" type="date" min={todayString()} value={date} onChange={e => { setDate(e.target.value); setTime(""); }} />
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
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" role="radiogroup" aria-label={t.book.chooseTime}>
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
                    <Label htmlFor="address">{t.servicesExtra.serviceAddress}</Label>
                    <Input id="address" placeholder={t.ui.addressPlaceholder} value={address} onChange={e => setAddress(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="notes">{t.flow.notes}</Label>
                    <Input id="notes" placeholder={t.flow.notesPlaceholder} value={notes} maxLength={1000} onChange={e => setNotes(e.target.value)} />
                  </div>
                  {policy && (
                    <p className="text-xs text-slate-500">
                      {t.book.policyNote.replace("{hours}", i.num(policy.freeCancelHours)).replace("{percent}", i.num(policy.lateCancelRefundPercent))}
                    </p>
                  )}
                </div>
              )}

              {bookingError && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md p-3">{bookingError}</p>
              )}
            </CardContent>
            <CardFooter className="flex justify-end space-x-2 border-t pt-4">
              <Button variant="outline" onClick={closeModal}>{t.servicesExtra.cancel}</Button>
              <Button
                onClick={submitBooking}
                disabled={bookingLoading || !selectedProvider}
                className="bg-teal-600 hover:bg-teal-700 text-white font-semibold"
              >
                {bookingLoading ? t.servicesExtra.confirming : t.servicesExtra.confirmBooking}
              </Button>
            </CardFooter>
          </Card>
        </div>
      )}

      {/* Add Service Modal Overlay */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-lg">
            <CardHeader>
              <CardTitle>{t.servicesExtra.addNewService}</CardTitle>
              <p className="text-sm text-muted-foreground">{t.servicesExtra.addNewSubtitle}</p>
            </CardHeader>
            <form onSubmit={handleAddService}>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="serviceName">{t.servicesExtra.serviceName}</Label>
                  <Input id="serviceName" placeholder={t.servicesExtra.serviceNamePlaceholder} value={newServiceName} onChange={(e) => setNewServiceName(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="serviceCategory">{t.servicesExtra.category}</Label>
                  <Input id="serviceCategory" placeholder={t.servicesExtra.categoryPlaceholder} value={newServiceCategory} onChange={(e) => setNewServiceCategory(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="serviceDescription">{t.servicesExtra.description}</Label>
                  <Input id="serviceDescription" placeholder={t.servicesExtra.descriptionPlaceholder} value={newServiceDescription} onChange={(e) => setNewServiceDescription(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="serviceImage">{t.servicesExtra.iconEmoji}</Label>
                  <Input id="serviceImage" placeholder={t.ui.emojiPlaceholder} value={newServiceImage} onChange={(e) => setNewServiceImage(e.target.value)} />
                </div>
              </CardContent>
              <CardFooter className="flex justify-end space-x-2 border-t pt-4">
                <Button type="button" variant="outline" onClick={() => setIsAddModalOpen(false)}>{t.servicesExtra.cancel}</Button>
                <Button type="submit" disabled={addLoading} className="bg-teal-600 hover:bg-teal-700">
                  {addLoading ? t.servicesExtra.creating : t.servicesExtra.createService}
                </Button>
              </CardFooter>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
