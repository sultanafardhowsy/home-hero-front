"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useState } from "react";

export default function ReferralsDashboard() {
  const [copied, setCopied] = useState(false);
  const referralLink = "https://homehero.com/ref/USER123";

  const handleCopy = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="p-8 space-y-8 min-h-screen bg-slate-50">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Referrals & Loyalty</h1>
        <p className="text-muted-foreground">Share HomeHero with friends and earn rewards.</p>
      </div>
      
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Your Loyalty Points</CardTitle>
            <CardDescription>Earn points for every booking and referral.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-extrabold text-blue-600">450 pts</div>
            <p className="text-sm mt-2 text-slate-600">50 points until your next $10 reward!</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Invite Friends</CardTitle>
            <CardDescription>Give a friend $15 off, and you get 100 points when they book.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex space-x-2">
              <Input readOnly value={referralLink} className="flex-1 bg-slate-100" />
              <Button onClick={handleCopy} variant="secondary">
                {copied ? "Copied!" : "Copy"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
