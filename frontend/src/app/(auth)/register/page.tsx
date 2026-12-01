"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { useLanguage } from "@/components/language-provider";
import { apiUrl } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [formData, setFormData] = useState({ name: "", email: "", password: "", role: "customer" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch(apiUrl("/api/auth/register"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || t.ui.registrationFailed);
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data));
      if (data.role === "provider") router.push("/dashboard/provider");
      else router.push("/dashboard/customer");
    } catch (err: any) {
      if (err.name === "TypeError" || err.message === "Failed to fetch") {
        setError(t.login.errorServer);
      } else {
        setError(err.message || t.ui.registrationFailed);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center bg-slate-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center">{t.register.title}</CardTitle>
          <CardDescription className="text-center">{t.register.subtitle}</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {error && <div className="bg-red-50 text-red-500 p-3 rounded-md text-sm">{error}</div>}
            <div className="space-y-2">
              <Label htmlFor="name">{t.register.name}</Label>
              <Input id="name" placeholder={t.ui.namePlaceholder} required value={formData.name} onChange={handleChange} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">{t.register.email}</Label>
              <Input id="email" type="email" placeholder="m@example.com" required value={formData.email} onChange={handleChange} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">{t.register.password}</Label>
              <Input id="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={formData.password} onChange={handleChange} />
              <p className="text-xs text-slate-500">{t.sec.rule}</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="role">{t.register.role}</Label>
              <select
                id="role"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                value={formData.role}
                onChange={handleChange}
              >
                <option value="customer">{t.register.roleCustomer}</option>
                <option value="provider">{t.register.roleProvider}</option>
              </select>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col space-y-4">
            <Button className="w-full" type="submit" disabled={loading} id="register-submit-btn">
              {loading ? t.register.creating : t.register.createAccount}
            </Button>
            <div className="text-center text-sm">
              {t.register.hasAccount}{" "}
              <Link href="/login" className="font-medium text-teal-600 hover:underline">
                {t.register.loginLink}
              </Link>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
