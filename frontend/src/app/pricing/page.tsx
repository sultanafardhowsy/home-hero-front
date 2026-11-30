"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLanguage } from "@/components/language-provider";
import { useMoney } from "@/lib/money";
import { ApiError, apiFetch, getStoredUser, StoredUser } from "@/lib/api";

// Display price only. The amount actually charged is the Stripe Price set on the
// server (STRIPE_PRO_PRICE_ID), so keep this in sync with your Stripe dashboard.
const PRO_PRICE_USD =
  Number(String(process.env.NEXT_PUBLIC_PRO_PRICE_LABEL || "9.99").replace(/[^0-9.]/g, "")) || 9.99;

function PricingContent() {
  const { t } = useLanguage();
  const { money, usd, isTaka } = useMoney();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [user, setUser] = useState<StoredUser | null>(null);
  const [plan, setPlan] = useState<"free" | "pro" | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const stored = getStoredUser();
    setUser(stored);
    if (stored?.role === "provider") {
      apiFetch<{ plan: "free" | "pro" }>("/api/providers/me")
        .then((p) => setPlan(p.plan))
        .catch(() => setPlan("free"));
    }
  }, []);

  const isProvider = user?.role === "provider";
  const canceled = searchParams.get("canceled");

  const handleUpgrade = async () => {
    if (!user) { router.push("/register"); return; }
    if (!isProvider) { setError(t.pricing.providersOnly); return; }
    setLoading(true);
    setError(null);
    try {
      const path = plan === "pro" ? "/api/payments/billing-portal" : "/api/payments/create-checkout-session";
      const data = await apiFetch<{ url: string }>(path, { method: "POST" });
      window.location.assign(data.url);
    } catch (e) {
      const err = e as ApiError;
      setError(err.message);
      setLoading(false);
    }
  };

  const plans = [
    { key: "free" as const, usdPrice: 0, highlight: false },
    { key: "pro" as const, usdPrice: PRO_PRICE_USD, highlight: true },
  ];

  return (
    <div className="min-h-screen bg-slate-50 p-8 flex flex-col items-center">
      <div className="max-w-4xl w-full space-y-10">
        <div className="text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900">{t.pricing.title}</h1>
          <p className="mt-4 text-xl text-slate-600">{t.pricing.subtitle}</p>
          <p className="mt-2 text-sm text-slate-500">{t.pricing.customersFree} {t.pricing.commissionNote}</p>
        </div>

        {(error || canceled) && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 text-center">
            {error || t.flow.paymentCanceled}
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-8">
          {plans.map((p) => {
            const planData = t.pricing.plans[p.key];
            const isCurrent = isProvider && plan === p.key;
            return (
              <Card
                key={p.key}
                className={`flex flex-col ${p.highlight ? "border-amber-500 border-2 shadow-lg" : ""}`}
              >
                <CardHeader>
                  <CardTitle className="text-2xl">{planData.name}</CardTitle>
                  <CardDescription>{planData.description}</CardDescription>
                  <div className="mt-4 text-3xl font-bold">
                    {money(p.usdPrice, { cents: p.usdPrice % 1 !== 0 })}
                    <span className="text-base font-normal text-slate-500">{t.pricing.perMonth}</span>
                    {isTaka && p.usdPrice > 0 && (
                      <span className="block text-xs font-normal text-slate-400">{usd(p.usdPrice)}{t.pricing.perMonth}</span>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="flex-1">
                  <ul className="space-y-3">
                    {planData.features.map((feature, i) => (
                      <li key={i} className="flex items-center text-sm text-slate-700">
                        <span className="mr-2 text-green-500">✓</span> {feature}
                      </li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter>
                  {p.key === "free" ? (
                    <Button
                      className="w-full"
                      variant="outline"
                      disabled={!!user}
                      onClick={() => router.push("/register")}
                    >
                      {isCurrent ? t.pricing.currentPlan : planData.button}
                    </Button>
                  ) : (
                    <Button
                      className="w-full bg-amber-500 hover:bg-amber-600 text-white"
                      onClick={handleUpgrade}
                      disabled={loading}
                    >
                      {loading ? t.pricing.redirecting : isCurrent ? t.pricing.manageBilling : planData.button}
                    </Button>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense fallback={<div className="p-8">Loading...</div>}>
      <PricingContent />
    </Suspense>
  );
}
