"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useI18n } from "@/lib/i18n";
import { formatUsd } from "@/lib/money";
import { ApiError, apiFetch } from "@/lib/api";

interface Receipt {
  number: string;
  viewer: "customer" | "provider" | "admin";
  paidAt: string;
  status: string;
  service: { title: string; category: string | null; price: number; priceUnit: string };
  date: string;
  time: string;
  address: string;
  customer: { name: string; email: string };
  provider: { businessName: string; serviceArea: string | null };
  amount: number;
  refunded: number;
  total: number;
  currency: string;
  platformFee?: number;
  providerEarnings?: number;
}

/** A printable receipt for a paid booking. Amounts are in US dollars, as charged. */
export default function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t } = useLanguage();
  const i = useI18n();
  const e = t.ext;
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Receipt>(`/api/bookings/${id}/receipt`).then(setReceipt).catch((err) => setError((err as ApiError).message));
  }, [id]);

  const back = receipt?.viewer === "provider" ? "/dashboard/provider" : receipt?.viewer === "admin" ? "/dashboard/admin" : "/dashboard/customer";
  const row = (label: string, value: string, strong = false) => (
    <div className={`flex justify-between gap-4 py-1.5 ${strong ? "border-t border-slate-200 pt-3 text-base font-bold text-slate-900" : "text-slate-700"}`}>
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="flex items-center justify-between print:hidden">
          <Link href={back} className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:underline">
            <ArrowLeft className="h-4 w-4" /> {t.nav.dashboard}
          </Link>
          {receipt && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
            >
              <Printer className="h-4 w-4" /> {e.print}
            </button>
          )}
        </div>

        {error && <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
        {!receipt && !error && <p className="text-sm text-slate-500">{t.common.loading}</p>}

        {receipt && (
          <article className="space-y-6 rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200 print:shadow-none print:ring-0">
            <header className="flex items-start justify-between gap-4">
              <div>
                <p className="text-2xl font-extrabold text-teal-700">HomeHero</p>
                <p className="text-sm text-slate-500">{e.receiptTitle}</p>
              </div>
              <div className="text-right text-sm text-slate-600">
                <p className="font-mono font-semibold text-slate-900">{receipt.number}</p>
                <p>{e.paidOn.replace("{date}", i.date(receipt.paidAt))}</p>
              </div>
            </header>

            <div className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{e.billedTo}</p>
                <p className="font-medium text-slate-900">{receipt.customer.name}</p>
                <p className="text-slate-600">{receipt.customer.email}</p>
                <p className="text-slate-600">{receipt.address}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{t.pub.offeredBy}</p>
                <p className="font-medium text-slate-900">{receipt.provider.businessName}</p>
                {receipt.provider.serviceArea && <p className="text-slate-600">{receipt.provider.serviceArea}</p>}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 p-4 text-sm print:bg-white print:ring-1 print:ring-slate-200">
              <p className="font-semibold text-slate-900">{receipt.service.title}</p>
              <p className="text-slate-600">
                {[receipt.service.category, `${i.date(receipt.date)} ${i.num(receipt.time)}`].filter(Boolean).join(" · ")}
              </p>
            </div>

            <div className="text-sm">
              {row(e.servicePrice, formatUsd(receipt.amount))}
              {receipt.refunded > 0 && row(e.refundedLine, `− ${formatUsd(receipt.refunded)}`)}
              {row(e.totalPaid, `${formatUsd(receipt.total)} ${receipt.currency}`, true)}
              {receipt.viewer !== "customer" && receipt.platformFee != null && (
                <div className="mt-4 rounded-lg bg-emerald-50 p-3 print:bg-white print:ring-1 print:ring-slate-200">
                  {row(t.flow.commission, `− ${formatUsd(receipt.platformFee)}`)}
                  {row(e.yourEarnings, formatUsd(receipt.providerEarnings ?? 0), true)}
                </div>
              )}
            </div>

            <footer className="border-t border-slate-100 pt-4 text-xs text-slate-500">{e.receiptFooter}</footer>
          </article>
        )}
      </div>
    </div>
  );
}
