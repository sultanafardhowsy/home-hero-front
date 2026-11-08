"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLanguage } from "@/components/language-provider";
import { API_BASE } from "@/lib/api";

interface User { _id: string; name: string; token: string; role: string; }
interface Booking {
  _id: string; date: string; time: string; status: string;
  address: string; price: number;
  service?: { name: string }; customer?: { name: string; email: string };
}
interface ProviderProfile {
  _id: string; businessName: string; skills: string[];
  pricing: number; experience: string; rating: number;
}

const ALL_SKILLS = [
  "Plumbing", "Electrical", "Cleaning", "Painting",
  "Gardening", "Assembly", "Roofing", "HVAC", "Carpentry", "Pest Control"
];

export default function ProviderDashboard() {
  const { t } = useLanguage();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProviderProfile | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [pricing, setPricing] = useState("75");
  const [experience, setExperience] = useState("");
  const router = useRouter();
  const apiBase = API_BASE;

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (!storedUser) { router.push("/login"); return; }
    try {
      const parsedUser = JSON.parse(storedUser);
      if (parsedUser.role !== "provider") { router.push("/dashboard/customer"); return; }
      setUser(parsedUser);
      loadDashboard(parsedUser.token);
    } catch { router.push("/login"); }
  }, [router]);

  const loadDashboard = async (token: string) => {
    setLoading(true);
    await Promise.all([fetchProfile(token), fetchBookings(token)]);
    setLoading(false);
  };

  const fetchProfile = async (token: string) => {
    try {
      const res = await fetch(`${apiBase}/api/providers/me`, { headers: { "Authorization": `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setProfile(data);
        setBusinessName(data.businessName || "");
        setSelectedSkills(data.skills || []);
        setPricing(String(data.pricing || 75));
        setExperience(data.experience || "");
        if (!data.skills || data.skills.length === 0) setShowSetup(true);
      }
    } catch (error) { console.error("Failed to fetch profile:", error); }
  };

  const fetchBookings = async (token: string) => {
    try {
      const res = await fetch(`${apiBase}/api/bookings`, { headers: { "Authorization": `Bearer ${token}` } });
      if (res.ok) {
        const text = await res.text();
        const data = text ? JSON.parse(text) : [];
        setBookings(Array.isArray(data) ? data : []);
      }
    } catch (error) { console.error("Failed to fetch bookings:", error); }
  };

  const saveProfile = async () => {
    if (!user) return;
    if (!businessName.trim()) { alert("Please enter your business name."); return; }
    if (selectedSkills.length === 0) { alert("Please select at least one skill."); return; }
    setProfileLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/providers/me`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${user.token}` },
        body: JSON.stringify({ businessName, skills: selectedSkills, pricing: Number(pricing), experience })
      });
      if (res.ok) {
        const data = await res.json();
        setProfile(data);
        setShowSetup(false);
        alert("Profile updated!");
      } else {
        const err = await res.json();
        alert("Failed to save: " + (err.message || "Unknown error"));
      }
    } catch (error) { console.error(error); alert("Failed to save profile."); }
    finally { setProfileLoading(false); }
  };

  const updateStatus = async (bookingId: string, status: string) => {
    if (!user) return;
    try {
      const res = await fetch(`${apiBase}/api/bookings/${bookingId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${user.token}` },
        body: JSON.stringify({ status })
      });
      if (res.ok) fetchBookings(user.token);
    } catch (error) { console.error(error); }
  };

  const toggleSkill = (skill: string) => {
    setSelectedSkills(prev => prev.includes(skill) ? prev.filter(s => s !== skill) : [...prev, skill]);
  };

  if (loading || !user) {
    return (
      <div className="p-8 min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-muted-foreground animate-pulse">{t.common.loading}</p>
      </div>
    );
  }

  const pendingBookings = bookings.filter(b => b.status === "Pending" || !b.status);
  const activeBookings = bookings.filter(b => ["Accepted", "In Progress", "On the Way"].includes(b.status));
  const completedBookings = bookings.filter(b => ["Completed", "Paid"].includes(b.status));
  const totalEarnings = completedBookings.reduce((acc, curr) => acc + (curr.price || 0), 0);

  return (
    <div className="p-8 space-y-8 min-h-screen bg-slate-50">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t.providerDash.welcome}</h1>
          <p className="text-muted-foreground">
            {profile?.businessName || user.name} · {t.providerDash.subtitle}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowSetup(!showSetup)}>
          {showSetup ? "Hide Profile" : "Edit Profile"}
        </Button>
      </div>

      {showSetup && (
        <Card className="border-teal-200 bg-teal-50/30">
          <CardHeader>
            <CardTitle className="text-teal-800">
              {profile?.skills?.length === 0 ? "⚙️ Complete Your Provider Profile" : "Edit Your Profile"}
            </CardTitle>
            <CardDescription>
              {profile?.skills?.length === 0
                ? "Set your business name and skills so customers can find and book you."
                : "Update your business information and skills."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="businessName">Business Name *</Label>
                <Input id="businessName" placeholder="e.g. John's Plumbing Services" value={businessName} onChange={e => setBusinessName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pricing">Hourly Rate (USD) *</Label>
                <Input id="pricing" type="number" placeholder="75" value={pricing} onChange={e => setPricing(e.target.value)} />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="experience">Years of Experience</Label>
                <Input id="experience" placeholder="e.g. 5 years" value={experience} onChange={e => setExperience(e.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Skills / Service Categories * <span className="text-muted-foreground font-normal">(select all that apply)</span></Label>
              <div className="flex flex-wrap gap-2">
                {ALL_SKILLS.map(skill => (
                  <button
                    key={skill} type="button" onClick={() => toggleSkill(skill)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                      selectedSkills.includes(skill)
                        ? "bg-teal-600 text-white border-teal-600"
                        : "bg-white text-slate-600 border-slate-300 hover:border-teal-400"
                    }`}
                  >{skill}</button>
                ))}
              </div>
            </div>
            <Button onClick={saveProfile} disabled={profileLoading} className="bg-teal-600 hover:bg-teal-700 text-white">
              {profileLoading ? t.common.loading : t.common.save + " Profile"}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">{t.providerDash.newBookings}</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-amber-600">{pendingBookings.length}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">{t.providerDash.activeJobs}</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-blue-600">{activeBookings.length}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">{t.providerDash.completed}</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-green-600">{completedBookings.length}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">{t.providerDash.totalEarnings}</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-teal-700">${totalEarnings}</div></CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Incoming Requests */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Incoming Requests
              {pendingBookings.length > 0 && <Badge className="bg-amber-500 text-white">{pendingBookings.length}</Badge>}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {pendingBookings.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p className="text-sm">No pending requests yet.</p>
                {(!profile?.skills || profile.skills.length === 0) && (
                  <p className="text-xs mt-2 text-amber-600">Complete your profile above to appear in customer searches.</p>
                )}
              </div>
            ) : (
              pendingBookings.map((booking) => (
                <div key={booking._id} className="p-4 border rounded-lg space-y-3 bg-white">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-semibold text-slate-900">{booking.service?.name || "Home Service"}</h4>
                      <p className="text-sm text-slate-600">Client: {booking.customer?.name || "Customer"}</p>
                      <p className="text-sm text-slate-500">{new Date(booking.date).toLocaleDateString()} at {booking.time}</p>
                      <p className="text-sm text-slate-500">📍 {booking.address}</p>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-blue-700">${booking.price || 0}</div>
                      <Badge variant="outline" className="text-amber-600 border-amber-400 mt-1">{t.customerDash.pending}</Badge>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Button onClick={() => updateStatus(booking._id, "Accepted")} className="w-full bg-green-600 hover:bg-green-700 text-white">✓ Accept</Button>
                    <Button onClick={() => updateStatus(booking._id, "Cancelled")} variant="outline" className="w-full text-red-600 border-red-200 hover:bg-red-50">✕ Decline</Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Active Jobs */}
        <Card>
          <CardHeader><CardTitle>Active Jobs &amp; Schedule</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {activeBookings.length === 0 && completedBookings.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">No active or completed jobs yet.</p>
            ) : (
              [...activeBookings, ...completedBookings.slice(0, 3)].map((booking) => (
                <div key={booking._id} className="p-4 border rounded-lg space-y-2 bg-white">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-semibold text-slate-900">{booking.service?.name || "Home Service"}</h4>
                      <p className="text-sm text-slate-600">Client: {booking.customer?.name || "Customer"}</p>
                      <p className="text-sm text-slate-500">{new Date(booking.date).toLocaleDateString()} at {booking.time}</p>
                      <p className="text-xs text-slate-500">📍 {booking.address}</p>
                    </div>
                    <div>
                      {booking.status === "Completed" ? (
                        <Badge className="bg-green-100 text-green-700">{t.providerDash.completed}</Badge>
                      ) : booking.status === "Paid" ? (
                        <Badge className="bg-purple-100 text-purple-700">{t.customerDash.paid}</Badge>
                      ) : (
                        <Badge className="bg-blue-100 text-blue-700">{t.customerDash.accepted}</Badge>
                      )}
                    </div>
                  </div>
                  {!["Completed", "Paid"].includes(booking.status) && (
                    <div className="flex space-x-2 mt-2">
                      <Button onClick={() => updateStatus(booking._id, "Completed")} className="w-full bg-teal-600 hover:bg-teal-700 text-white" size="sm">
                        Mark as Completed
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
