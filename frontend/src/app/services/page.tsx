"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  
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
  
  const router = useRouter();

  useEffect(() => {
    fetch("http://localhost:5000/api/services")
      .then(res => res.json())
      .then(data => {
        setServices(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to fetch services:", err);
        setLoading(false);
      });
  }, []);

  const openBookingModal = async (service: Service) => {
    const token = localStorage.getItem("user");
    if (!token) {
      router.push("/login");
      return;
    }

    setSelectedService(service);
    setLoadingProviders(true);
    
    try {
      const res = await fetch(`http://localhost:5000/api/services/${service._id}/providers`);
      const data = await res.json();
      setProviders(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingProviders(false);
    }
  };

  const submitBooking = async () => {
    if (!selectedService || !selectedProvider || !date || !time || !address) return;
    
    setBookingLoading(true);
    try {
      const userStr = localStorage.getItem("user");
      if (!userStr) return;
      const user = JSON.parse(userStr);

      const res = await fetch("http://localhost:5000/api/bookings", {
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
          price: selectedProvider.pricing
        })
      });

      if (res.ok) {
        alert("Booking successful! You can view it in your dashboard.");
        closeModal();
        router.push("/dashboard/customer");
      } else {
        alert("Failed to book service.");
      }
    } catch (error) {
      console.error(error);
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
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900">Our Services</h1>
          <p className="mt-2 text-lg text-slate-600">Find the right professional for your needs.</p>
        </div>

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
                    <Button className="w-full" onClick={() => openBookingModal(service)}>Book Now</Button>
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
              <CardTitle>Book {selectedService.name}</CardTitle>
              <p className="text-sm text-muted-foreground">Select a provider and choose a time.</p>
            </CardHeader>
            <CardContent className="space-y-6">
              
              <div className="space-y-3">
                <Label className="text-base font-semibold">1. Select Provider</Label>
                {loadingProviders ? (
                   <p className="text-sm text-slate-500">Finding providers...</p>
                ) : providers.length === 0 ? (
                   <p className="text-sm text-red-500">No providers available for this service currently.</p>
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
                  <Label className="text-base font-semibold">2. Booking Details</Label>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="date">Date</Label>
                      <Input id="date" type="date" value={date} onChange={e => setDate(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="time">Time</Label>
                      <Input id="time" type="time" value={time} onChange={e => setTime(e.target.value)} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="address">Service Address</Label>
                    <Input id="address" placeholder="123 Main St, City" value={address} onChange={e => setAddress(e.target.value)} />
                  </div>
                </div>
              )}

            </CardContent>
            <CardFooter className="flex justify-end space-x-2 border-t pt-4">
              <Button variant="outline" onClick={closeModal}>Cancel</Button>
              <Button 
                onClick={submitBooking} 
                disabled={!selectedProvider || !date || !time || !address || bookingLoading}
              >
                {bookingLoading ? "Confirming..." : "Confirm Booking"}
              </Button>
            </CardFooter>
          </Card>
        </div>
      )}
    </div>
  );
}
