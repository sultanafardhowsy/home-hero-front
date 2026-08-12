"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";

interface User {
  _id: string;
  name: string;
  token: string;
  role: string;
}

interface Booking {
  _id: string;
  date: string;
  time: string;
  status: string;
  address: string;
  price: number;
  service?: {
    name: string;
  };
  customer?: {
    name: string;
    email: string;
  };
}

export default function ProviderDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (!storedUser) {
      router.push("/login");
      return;
    }

    const parsedUser = JSON.parse(storedUser);
    if (parsedUser.role !== "provider") {
      router.push("/dashboard/customer");
      return;
    }
    setUser(parsedUser);

    fetchBookings(parsedUser.token);
  }, [router]);

  const fetchBookings = async (token: string) => {
    try {
      const response = await fetch("http://localhost:5000/api/bookings", {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setBookings(data);
      }
    } catch (error) {
      console.error("Failed to fetch bookings:", error);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (bookingId: string, status: string) => {
    if (!user) return;
    try {
      const res = await fetch(`http://localhost:5000/api/bookings/${bookingId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${user.token}`
        },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        fetchBookings(user.token);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const startChat = (bookingId: string) => {
    router.push(`/chat?bookingId=${bookingId}`);
  };

  if (loading || !user) {
    return <div className="p-8"><p>Loading dashboard...</p></div>;
  }

  const pendingBookings = bookings.filter(b => b.status === "Pending" || !b.status);
  const totalEarnings = bookings.filter(b => b.status === "Completed").reduce((acc, curr) => acc + (curr.price || 0), 0);

  return (
    <div className="p-8 space-y-8 min-h-screen bg-slate-50">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Provider Dashboard</h1>
        <p className="text-muted-foreground">Manage your services and bookings.</p>
      </div>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Pending Requests</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingBookings.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Bookings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{bookings.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Earnings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalEarnings}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Incoming Requests</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {pendingBookings.length === 0 ? (
              <p className="text-sm text-muted-foreground">No new requests.</p>
            ) : (
              pendingBookings.map((booking) => (
                <div key={booking._id} className="p-4 border rounded-lg space-y-3 bg-white">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-semibold text-slate-900">{booking.service?.name}</h4>
                      <p className="text-sm text-slate-600">Client: {booking.customer?.name}</p>
                      <p className="text-sm text-slate-500">Date: {new Date(booking.date).toLocaleDateString()} at {booking.time}</p>
                      <p className="text-sm text-slate-500">Address: {booking.address}</p>
                    </div>
                    <div className="font-bold text-blue-700">${booking.price}</div>
                  </div>
                  <div className="flex space-x-2 pt-2">
                    <Button onClick={() => updateStatus(booking._id, 'Accepted')} className="w-full bg-green-600 hover:bg-green-700">Accept</Button>
                    <Button onClick={() => updateStatus(booking._id, 'Rejected')} variant="outline" className="w-full text-red-600 border-red-200 hover:bg-red-50">Reject</Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Your Schedule</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {bookings.filter(b => b.status === "Accepted").map((booking) => (
               <div key={booking._id} className="p-4 border rounded-lg space-y-2 bg-white">
                 <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-semibold text-slate-900">{booking.service?.name}</h4>
                      <p className="text-sm text-slate-500">{new Date(booking.date).toLocaleDateString()} at {booking.time}</p>
                    </div>
                    <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-200">Accepted</Badge>
                 </div>
                 <div className="flex space-x-2 mt-2">
                    <Button variant="secondary" onClick={() => startChat(booking._id)} className="w-full">Message Client</Button>
                    <Button onClick={() => updateStatus(booking._id, 'Completed')} className="w-full">Mark Completed</Button>
                 </div>
               </div>
            ))}
            {bookings.filter(b => b.status === "Accepted").length === 0 && (
              <p className="text-sm text-muted-foreground">No upcoming accepted jobs.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
