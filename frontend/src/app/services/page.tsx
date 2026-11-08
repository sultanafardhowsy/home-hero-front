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
import { API_BASE } from "@/lib/api";

interface Service {
  _id: string;
  name: string;
  category: string;
  description: string;
  image: string;
}

interface Provider {
  _id: string;
  user: { _id: string; name: string; email: string };
  businessName: string;
  pricing: number;
  rating: number;
}

export default function ServicesPage() {
  const { t } = useLanguage();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Booking Modal State
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loadingProviders, setLoadingProviders] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null);

  // Booking Form State
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [address, setAddress] = useState("");
  const [bookingLoading, setBookingLoading] = useState(false);

  // Add Service Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newServiceName, setNewServiceName] = useState("");
  const [newServiceCategory, setNewServiceCategory] = useState("");
  const [newServiceDescription, setNewServiceDescription] = useState("");
  const [newServiceImage, setNewServiceImage] = useState("🛠️");
  const [addLoading, setAddLoading] = useState(false);

  const router = useRouter();

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newServiceName || !newServiceCategory || !newServiceDescription) return;

    setAddLoading(true);
    try {
      const apiBase = API_BASE;
      const res = await fetch(`${apiBase}/api/services`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newServiceName,
          category: newServiceCategory,
          description: newServiceDescription,
          image: newServiceImage || "🛠️",
        }),
      });

      if (res.ok) {
        setIsAddModalOpen(false);
        setNewServiceName("");
        setNewServiceCategory("");
        setNewServiceDescription("");
        setNewServiceImage("🛠️");
        fetchServices();
      } else {
        alert("Failed to add service. Please check fields.");
      }
    } catch (err) {
      console.error(err);
      alert("Error adding service.");
    } finally {
      setAddLoading(false);
    }
  };

  const fetchServices = async () => {
    setLoading(true);
    setError(null);
    try {
      const apiBase = API_BASE;
      const res = await fetch(`${apiBase}/api/services`);
      if (!res.ok) {
        throw new Error(`Server responded with status ${res.status}`);
      }
      const data = await res.json();
      if (Array.isArray(data)) {
        setServices(data);
      } else {
        setServices([]);
      }
    } catch (err: any) {
      setError("Unable to connect to the backend server. Please start the dev server by running 'npm run dev'.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const openBookingModal = async (service: Service) => {
    const userStr = localStorage.getItem("user");
    if (!userStr) {
      router.push("/login");
      return;
    }

    setSelectedService(service);
    setLoadingProviders(true);
    
    try {
      const apiBase = API_BASE;
      const res = await fetch(`${apiBase}/api/services/${service._id}/providers`);
      let data = await res.json();

      // If no providers match exact skill, fetch general providers as fallback
      if (!Array.isArray(data) || data.length === 0) {
        const fallbackRes = await fetch(`${apiBase}/api/providers`);
        if (fallbackRes.ok) {
          const fallbackData = await fallbackRes.json();
          if (Array.isArray(fallbackData) && fallbackData.length > 0) {
            data = fallbackData;
          }
        }
      }

      setProviders(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to load providers:", err);
    } finally {
      setLoadingProviders(false);
    }
  };

  const submitBooking = async () => {
    if (!selectedService) return;
    
    if (!selectedProvider) {
      alert("Please select a provider first.");
      return;
    }
    if (!date) {
      alert("Please select a booking date.");
      return;
    }
    if (!time) {
      alert("Please select a booking time.");
      return;
    }
    if (!address) {
      alert("Please enter the service address.");
      return;
    }

    setBookingLoading(true);
    try {
      const userStr = localStorage.getItem("user");
      if (!userStr) {
        router.push("/login");
        return;
      }
      const user = JSON.parse(userStr);

      const apiBase = API_BASE;
      const res = await fetch(`${apiBase}/api/bookings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${user.token}`
        },
        body: JSON.stringify({
          providerId: selectedProvider._id,
          serviceId: selectedService._id,
          date,
          time,
          address,
          price: selectedProvider.pricing || 50
        })
      });

      if (res.ok) {
        alert("Booking successful! You can view it in your customer dashboard.");
        closeModal();
        router.push("/dashboard/customer");
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(`Failed to book service: ${errData.message || res.statusText}`);
      }
    } catch (error) {
      console.error("Error submitting booking:", error);
      alert("Error submitting booking. Please ensure backend server is running.");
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
  };

  return (
    <div className="min-h-screen bg-slate-50 p-8 relative">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900">{t.services.title}</h1>
            <p className="mt-2 text-lg text-slate-600">{t.services.subtitle}</p>
          </div>
          <Button 
            className="bg-teal-600 hover:bg-teal-700 text-white font-semibold shadow-md shrink-0 self-start sm:self-auto"
            onClick={() => setIsAddModalOpen(true)}
          >
            {t.services.addNew}
          </Button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <p className="font-semibold">Connection Error</p>
              <p className="text-sm">{error}</p>
            </div>
            <Button variant="outline" className="border-red-300 text-red-700 hover:bg-red-100 shrink-0" onClick={fetchServices}>
              Retry Connection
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
                <Card key={service._id} className="hover:shadow-lg transition-shadow relative overflow-hidden">
                  <CardHeader className="text-center pb-2">
                    <div className="text-6xl mb-4">{service.image}</div>
                    <CardTitle>{service.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-center">
                    <Badge variant="outline" className="text-muted-foreground mb-3">{service.category}</Badge>
                    <p className="text-sm text-slate-600 line-clamp-2">{service.description}</p>
                  </CardContent>
                  <CardFooter>
                    <Button className="w-full" onClick={() => openBookingModal(service)}>{t.services.bookNow}</Button>
                  </CardFooter>
                </Card>
              ))}
        </div>
      </div>

      {/* Booking Modal Overlay */}
      {selectedService && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <CardTitle>{t.services.bookNow} {selectedService.name}</CardTitle>
              <p className="text-sm text-muted-foreground">{t.services.selectProvider}</p>
            </CardHeader>
            <CardContent className="space-y-6">
              
              <div className="space-y-3">
                <Label className="text-base font-semibold">{t.servicesExtra.selectProviderLabel}</Label>
                {loadingProviders ? (
                   <p className="text-sm text-slate-500">{t.servicesExtra.findingProviders}</p>
                ) : providers.length === 0 ? (
                   <p className="text-sm text-red-500">{t.servicesExtra.noProviders}</p>
                ) : (
                  <div className="grid gap-3">
                    {providers.map(p => (
                      <div 
                        key={p._id} 
                        onClick={() => setSelectedProvider(p)}
                        className={`p-4 border rounded-lg cursor-pointer transition-colors flex justify-between items-center ${selectedProvider?._id === p._id ? 'border-blue-600 bg-blue-50' : 'hover:border-slate-300'}`}
                      >
                        <div>
                          <p className="font-semibold text-slate-900">{p.businessName}</p>
                          <p className="text-sm text-slate-500">⭐ {p.rating} / 5</p>
                        </div>
                        <div className="font-bold text-slate-900">
                          ${p.pricing}/hr
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {selectedProvider && (
                <div className="space-y-4 animate-in fade-in slide-in-from-top-4">
                  <Label className="text-base font-semibold">{t.servicesExtra.bookingDetailsLabel}</Label>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="date">{t.servicesExtra.date}</Label>
                      <Input id="date" type="date" value={date} onChange={e => setDate(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="time">{t.servicesExtra.time}</Label>
                      <Input id="time" type="time" value={time} onChange={e => setTime(e.target.value)} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="address">{t.servicesExtra.serviceAddress}</Label>
                    <Input id="address" placeholder="123 Main St, City" value={address} onChange={e => setAddress(e.target.value)} />
                  </div>
                </div>
              )}

            </CardContent>
            <CardFooter className="flex justify-end space-x-2 border-t pt-4">
              <Button variant="outline" onClick={closeModal}>{t.servicesExtra.cancel}</Button>
              <Button
                onClick={submitBooking}
                disabled={bookingLoading}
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
                  <Input id="serviceImage" placeholder="e.g. 🧺 or 🔨" value={newServiceImage} onChange={(e) => setNewServiceImage(e.target.value)} />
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
