"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useState } from "react";

const PLANS = [
  {
    id: "price_free_dummy",
    name: "Basic",
    price: "$0/month",
    description: "Perfect for getting started.",
    features: ["Standard listing", "Accept up to 5 bookings/mo", "Basic support"],
    buttonText: "Current Plan",
  },
  {
    id: "price_premium_dummy",
    name: "Premium",
    price: "$29/month",
    description: "Grow your service business.",
    features: ["Higher ranking in search", "Unlimited bookings", "Priority support"],
    buttonText: "Upgrade to Premium",
  },
  {
    id: "price_featured_dummy",
    name: "Featured",
    price: "$99/month",
    description: "Dominate your local area.",
    features: ["Top 3 placement in search", "AI automated replies", "Dedicated account manager"],
    buttonText: "Get Featured",
  },
];

export default function PricingPage() {
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const handleSubscribe = async (priceId: string) => {
    if (priceId === "price_free_dummy") return;
    
    setLoadingId(priceId);
    try {
      const response = await fetch("http://localhost:5000/api/payments/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priceId, providerId: "dummy_provider_id" }),
      });
      const data = await response.json();
      if (data.url) {
        window.location.href = data.url; // Redirect to Stripe Checkout
      }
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
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900">Provider Plans</h1>
          <p className="mt-4 text-xl text-slate-600">Choose the right plan to grow your home service business.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {PLANS.map((plan) => (
            <Card key={plan.id} className={`flex flex-col ${plan.name === 'Premium' ? 'border-blue-600 border-2 shadow-lg scale-105' : ''}`}>
              <CardHeader>
                <CardTitle className="text-2xl">{plan.name}</CardTitle>
                <CardDescription>{plan.description}</CardDescription>
                <div className="mt-4 text-3xl font-bold">{plan.price}</div>
              </CardHeader>
              <CardContent className="flex-1">
                <ul className="space-y-3">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-center text-sm text-slate-700">
                      <span className="mr-2 text-green-500">✓</span> {feature}
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter>
                <Button 
                  className="w-full" 
                  variant={plan.name === 'Premium' ? 'default' : 'outline'}
                  onClick={() => handleSubscribe(plan.id)}
                  disabled={loadingId === plan.id || plan.name === 'Basic'}
                >
                  {loadingId === plan.id ? "Redirecting..." : plan.buttonText}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
