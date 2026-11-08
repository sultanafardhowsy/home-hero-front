"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { apiUrl } from "@/lib/api";

export default function PricingPage() {
  const { t } = useLanguage();
  const [loadingId, setLoadingId] = useState<string | null>(null);

  // Plans are derived from translations so they switch with language
  const PLANS = [
    {
      id: "price_free_dummy",
      key: "basic" as const,
      price: "$0/month",
      highlight: false,
    },
    {
      id: "price_premium_dummy",
      key: "premium" as const,
      price: "$29/month",
      highlight: true,
    },
    {
      id: "price_featured_dummy",
      key: "featured" as const,
      price: "$99/month",
      highlight: false,
    },
  ];

  const handleSubscribe = async (priceId: string) => {
    if (priceId === "price_free_dummy") return;
    setLoadingId(priceId);
    try {
      const response = await fetch(apiUrl("/api/payments/create-checkout-session"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priceId, providerId: "dummy_provider_id" }),
      });
      const data = await response.json();
      if (data.url) window.location.href = data.url;
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-8 flex flex-col items-center">
      <div className="max-w-6xl w-full space-y-12">
        <div className="text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900">{t.pricing.title}</h1>
          <p className="mt-4 text-xl text-slate-600">{t.pricing.subtitle}</p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {PLANS.map((plan) => {
            const planData = t.pricing.plans[plan.key];
            return (
              <Card
                key={plan.id}
                className={`flex flex-col ${plan.highlight ? "border-blue-600 border-2 shadow-lg scale-105" : ""}`}
              >
                <CardHeader>
                  <CardTitle className="text-2xl">{planData.name}</CardTitle>
                  <CardDescription>{planData.description}</CardDescription>
                  <div className="mt-4 text-3xl font-bold">{plan.price}</div>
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
                  <Button
                    className="w-full"
                    variant={plan.highlight ? "default" : "outline"}
                    onClick={() => handleSubscribe(plan.id)}
                    disabled={loadingId === plan.id || plan.id === "price_free_dummy"}
                  >
                    {loadingId === plan.id ? t.pricing.redirecting : planData.button}
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
