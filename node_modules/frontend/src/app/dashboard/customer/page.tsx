"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/language-provider";
import { API_BASE } from "@/lib/api";

// Example Types based on backend data
interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  token: string;
}

interface Booking {
  _id: string;
  date: string;
  time: string;
  status?: string;
  service?: {
    name: string;
  };
  provider?: {
    businessName: string;
  };
}

function DashboardContent() {
  const { t } = useLanguage();
  const [user, setUser] = useState<User | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    // 1. Fetch user from localStorage
    const storedUser = localStorage.getItem("user");
    if (!storedUser) {
      router.push("/login"); // Redirect to login if no user
      return;
    }

    const parsedUser = JSON.parse(storedUser);
    setUser(parsedUser);

    // 2. Fetch bookings from API
    const fetchBookings = async () => {
      try {
      const apiBase = API_BASE;
        const response = await fetch(`${apiBase}/api/bookings`, {
          headers: {
            "Authorization": `Bearer ${parsedUser.token}`
          }
        });
        if (response.ok) {
          const text = await response.text();
          const data = text ? JSON.parse(text) : [];
          setBookings(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error("Failed to fetch bookings:", error);
      } finally {
        setLoading(false);
      }
    };


    fetchBookings();
  }, [router]);

  useEffect(() => {
    // Handle Stripe Success Redirect
    const success = searchParams.get("success");
    const bookingId = searchParams.get("booking_id");
    
    if (success && bookingId && user) {
      const apiBase = API_BASE;
      // Mark booking as paid in backend
      fetch(`${apiBase}/api/bookings/${bookingId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${user.token}`
        },
        body: JSON.stringify({ status: "Paid" })
      }).then(() => {
        alert("Payment successful! Thank you.");
        // Clean URL
        router.replace("/dashboard/customer");
      }).catch(err => console.error("Failed to update status after payment", err));
    }
  }, [searchParams, user, router]);

  const handlePayment = async (bookingId: string) => {
    if (!user) return;
    setIsProcessingPayment(true);
    try {
      const apiBase = API_BASE;
      const res = await fetch(`${apiBase}/api/payments/checkout-booking`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${user.token}`
        },
        body: JSON.stringify({ bookingId })
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url; // Redirect to Stripe
      } else {
        alert("Failed to initiate payment: " + data.error);
        setIsProcessingPayment(false);
      }
    } catch (err) {
      console.error(err);
      setIsProcessingPayment(false);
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

  const upcomingBookings = bookings.filter(b => {
    if (!b.date) return false;
    const bookingDate = new Date(b.date);
    bookingDate.setHours(0, 0, 0, 0);
    return bookingDate >= today;
  });

  const pastBookings = bookings.filter(b => {
    if (!b.date) return false;
    const bookingDate = new Date(b.date);
    bookingDate.setHours(0, 0, 0, 0);
    return bookingDate < today;
  });

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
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
          <h1 className="text-3xl font-bold tracking-tight">{t.customerDash.welcome}, {user.name.split(' ')[0]}!</h1>
          <p className="text-muted-foreground">{t.customerDash.subtitle}</p>
        </div>
      </div>
      
      <Separator />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t.customerDash.upcoming}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{upcomingBookings.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t.customerDash.past}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pastBookings.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t.customerDash.saved}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>{t.customerDash.recentActivity}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {bookings.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">{t.customerDash.noBookings}</p>
            ) : (
              bookings.slice(0, 5).map((booking, i) => (
                <div key={booking._id} className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-sm font-medium">
                        {booking.service?.name || 'Home Service'}
                        <span className="text-muted-foreground font-normal ml-1">{t.customerDash.with} {booking.provider?.businessName || 'Provider'}</span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(booking.date).toLocaleDateString()} at {booking.time}
                      </p>
                    </div>
                    <div className="flex flex-col items-end space-y-2">
                      {booking.status === "Paid" ? (
                        <Badge variant="default" className="bg-purple-600 hover:bg-purple-700">{t.customerDash.paid}</Badge>
                      ) : booking.status === "Completed" ? (
                        <Button size="sm" onClick={() => handlePayment(booking._id)} disabled={isProcessingPayment}>
                          {isProcessingPayment ? t.common.processing : t.common.payNow}
                        </Button>
                      ) : booking.status === "Accepted" ? (
                        <Badge variant="default" className="bg-blue-600 hover:bg-blue-700">{t.customerDash.accepted}</Badge>
                      ) : (
                        <Badge variant="outline" className="text-amber-600 border-amber-600 bg-amber-50">{t.customerDash.pending}</Badge>
                      )}
                    </div>
                  </div>
                  {i < bookings.length - 1 && <Separator />}
                </div>
              ))
            )}
          </CardContent>
        </Card>
        
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>{t.customerDash.recommended}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
             <div className="flex items-center space-x-4">
              <Avatar>
                <AvatarFallback className="bg-blue-100 text-blue-600">⚡</AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium">Electrical Inspection</p>
                <p className="text-xs text-muted-foreground">Keep your home safe.</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Avatar>
                <AvatarFallback className="bg-emerald-100 text-emerald-600">🌿</AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium">Lawn Mowing</p>
                <p className="text-xs text-muted-foreground">Top rated professionals.</p>
              </div>
            </div>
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
