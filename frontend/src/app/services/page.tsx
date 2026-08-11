"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

const SERVICES = [
  { id: 1, name: "Home Cleaning", category: "Cleaning", price: "$50/hr", image: "🧹", featured: true },
  { id: 2, name: "Plumbing Repair", category: "Plumbing", price: "$80/hr", image: "🔧", featured: false },
  { id: 3, name: "Electrical Wiring", category: "Electrical", price: "$90/hr", image: "⚡", featured: true },
  { id: 4, name: "House Painting", category: "Painting", price: "$40/hr", image: "🎨", featured: false },
  { id: 5, name: "Lawn Care", category: "Gardening", price: "$35/hr", image: "🌱", featured: false },
  { id: 6, name: "Furniture Assembly", category: "Assembly", price: "$45/hr", image: "🛋️", featured: false },
];

export default function ServicesPage() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 1500); // Simulate network request
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 p-8">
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
            : SERVICES.map((service) => (
                <Card key={service.id} className="hover:shadow-lg transition-shadow relative overflow-hidden">
                  {service.featured && (
                    <div className="absolute top-4 right-4">
                      <Badge className="bg-amber-500 hover:bg-amber-600">Featured</Badge>
                    </div>
                  )}
                  <CardHeader className="text-center pb-2">
                    <div className="text-6xl mb-4">{service.image}</div>
                    <CardTitle>{service.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-center">
                    <Badge variant="outline" className="text-muted-foreground">{service.category}</Badge>
                    <p className="font-semibold text-lg mt-3 text-slate-900">{service.price}</p>
                  </CardContent>
                  <CardFooter>
                    <Button className="w-full">Book Now</Button>
                  </CardFooter>
                </Card>
              ))}
        </div>
      </div>
    </div>
  );
}
