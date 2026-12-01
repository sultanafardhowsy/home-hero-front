"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Crown } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useMoney } from "@/lib/money";
import { useI18n } from "@/lib/i18n";
import { ApiError, apiFetch, getStoredUser, Plan, StoredUser } from "@/lib/api";

// Plans come from the server (SubscriptionPlan collection), so limits and prices
// shown here always match what the backend enforces and Stripe charges.
function PricingContent() {
  const { t } = useLanguage();
  const { money, usd, isTaka } = useMoney();
  const i = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [user, setUser] = useState<StoredUser | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [currentPlan, setCurrentPlan] = useState<string | null>(null);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const stored = getStoredUser();
    setUser(stored);
    apiFetch<Plan[]>("/api/plans", { auth: false }).then(setPlans).catch((e) => setError((e as ApiError).message));
    if (stored?.role === "provider") {
      apiFetch<{ plan: string }>("/api/providers/me")
        .then((p) => setCurrentPlan(p.plan || "free"))
        .catch(() => setCurrentPlan("free"));
    }
  }, []);

  const isProvider = user?.role === "provider";
  const isSubscribed = !!currentPlan && currentPlan !== "free";
  const canceled = searchParams.get("canceled");

  const choose = async (plan: Plan) => {
    if (!user) { router.push("/register"); return; }
    if (!isProvider) { setError(t.pricing.providersOnly); return; }
    setLoadingKey(plan.key);
    setError(null);
    try {
      // Already subscribed: switching or cancelling happens in Stripe's billing portal.
      const data = isSubscribed
        ? await apiFetch<{ url: string }>("/api/payments/billing-portal", { method: "POST" })
        : await apiFetch<{ url: string }>("/api/payments/create-checkout-session", { method: "POST", body: { plan: plan.key } });
      window.location.assign(data.url);
    } catch (e) {
      setError((e as ApiError).message);
      setLoadingKey(null);
    }
  };

  const copy = (key: string) => (t.svc.plans as Record<string, { description: string; features: readonly string[] }>)[key];
  const limitText = (p: Plan) =>
    p.serviceLimit == null
      ? t.svc.unlimitedServices
      : (p.serviceLimit === 1 ? t.svc.servicesCountOne : t.svc.servicesCount).replace("{n}", i.num(p.serviceLimit));
  const planName = (p: Plan) => (i.bn && p.nameBn) || p.name;

  return (
    <div className="min-h-screen bg-slate-50 p-8 flex flex-col items-center">
      <div className="max-w-6xl w-full space-y-10">
        <div className="text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900">{t.pricing.title}</h1>
          <p className="mt-4 text-xl text-slate-600">{t.pricing.subtitle}</p>
          <p className="mt-2 text-sm text-slate-500">{t.pricing.customersFree} {t.pricing.commissionNote}</p>
        </div>

        {(error || canceled) && (
          <div className="rounded-lg border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900 text-center">
            {error || t.flow.paymentCanceled}
          </div>
        )}

        <div className="grid gap-8 md:grid-cols-3">
          {plans.map((p) => {
            const c = copy(p.key);
            const isCurrent = isProvider && currentPlan === p.key;
            const highlight = p.key === "pro";
            const free = p.priceMonthly === 0;
            return (
              <Card
                key={p.key}
                className={`relative flex flex-col ${highlight ? "border-teal-500 border-2 shadow-lg" : ""} ${isCurrent ? "ring-2 ring-teal-300" : ""}`}
              >
                {isCurrent && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-teal-600 px-3 py-0.5 text-xs font-semibold text-white">
                    {t.svc.currentPlan}
                  </span>
                )}
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-2xl">
                    {!free && <Crown className="h-5 w-5 text-amber-500" />} {planName(p)}
                  </CardTitle>
                  <CardDescription>{c?.description}</CardDescription>
                  <div className="mt-4 text-3xl font-bold">
                    {money(p.priceMonthly, { cents: p.priceMonthly % 1 !== 0 })}
                    <span className="text-base font-normal text-slate-500">{t.pricing.perMonth}</span>
                    {isTaka && !free && (
                      <span className="block text-xs font-normal text-slate-400">{usd(p.priceMonthly)}{t.pricing.perMonth}</span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-teal-700">{limitText(p)}</p>
                </CardHeader>
                <CardContent className="flex-1">
                  <ul className="space-y-3">
                    {(c?.features || []).map((feature) => (
                      <li key={feature} className="flex items-center text-sm text-slate-700">
                        <Check className="mr-2 h-4 w-4 text-teal-500" /> {feature}
                      </li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter>
                  {free ? (
                    <Button className="w-full" variant="outline" disabled={!!user} onClick={() => router.push("/register")}>
                      {isCurrent ? t.svc.currentPlan : t.pricing.plans.free.button}
                    </Button>
                  ) : (
                    <Button
                      className="w-full bg-teal-500 hover:bg-teal-600 text-white"
                      onClick={() => choose(p)}
                      disabled={loadingKey !== null}
                    >
                      {loadingKey === p.key
                        ? t.pricing.redirecting
                        : isSubscribed
                          ? t.pricing.manageBilling
                          : t.svc.choosePlan.replace("{plan}", planName(p))}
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
    <Suspense fallback={<div className="p-8">…</div>}>
      <PricingContent />
    </Suspense>
  );
}
