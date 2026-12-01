"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useEffect, useState } from "react";
import { Gift, Users, Star } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { bnDigits } from "@/lib/i18n";

export default function ReferralsDashboard() {
  const { t, language } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [referralLink, setReferralLink] = useState("https://homehero.com/ref/...");

  useEffect(() => {
    // Use the real user ID from localStorage
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        const user = JSON.parse(storedUser);
        const userId = user._id || user.id || "USER";
        setReferralLink(`https://homehero.com/ref/${userId}`);
      } catch {
        // keep default
      }
    }
  }, []);

  const handleCopy = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="p-8 space-y-8 min-h-screen bg-slate-50">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t.referrals.title}</h1>
        <p className="text-muted-foreground mt-1">{t.referrals.subtitle}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{t.referrals.loyaltyPoints}</CardTitle>
            <div className="p-2 rounded-lg bg-teal-50"><Star className="h-4 w-4 text-teal-600" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-extrabold text-teal-600">{language === "bn" ? bnDigits(450) : 450} {t.ui.pts}</div>
            <p className="text-sm mt-2 text-slate-500">{t.referrals.pointsUntil}</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{t.referrals.friendsReferred}</CardTitle>
            <div className="p-2 rounded-lg bg-emerald-50"><Users className="h-4 w-4 text-emerald-600" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-extrabold text-emerald-600">3</div>
            <p className="text-sm mt-2 text-slate-500">{t.referrals.eachFriend}</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{t.servicesExtra.rewardsEarned}</CardTitle>
            <div className="p-2 rounded-lg bg-emerald-50"><Gift className="h-4 w-4 text-emerald-600" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-extrabold text-emerald-600">$30</div>
            <p className="text-sm mt-2 text-slate-500">{t.servicesExtra.redeemed}</p>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>{t.referrals.inviteFriends}</CardTitle>
          <CardDescription>{t.referrals.inviteDesc}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex space-x-2">
            <Input readOnly value={referralLink} className="flex-1 bg-slate-100 font-mono text-sm" id="referral-link-input" />
            <Button onClick={handleCopy} variant="secondary" id="copy-referral-btn" className="min-w-[80px]">
              {copied ? t.referrals.copied : t.referrals.copy}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">{t.referrals.shareNote}</p>
        </CardContent>
      </Card>
    </div>
  );
}
