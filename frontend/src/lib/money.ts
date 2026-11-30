"use client";

import { useLanguage } from "@/components/language-provider";

/**
 * All prices are stored and charged in US dollars. In Bangla, amounts are shown
 * converted to taka at this fixed rate (display only; Stripe still charges USD).
 * Set NEXT_PUBLIC_USD_TO_BDT to update the rate.
 */
export const USD_TO_BDT = Number(process.env.NEXT_PUBLIC_USD_TO_BDT) > 0 ? Number(process.env.NEXT_PUBLIC_USD_TO_BDT) : 120;

const bnNumber = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 0 });

/** "$80" / "$80.00" in English, "৳৯,৬০০" in Bangla. */
export const formatMoney = (usd: number, language: string, opts: { cents?: boolean } = {}): string => {
  const n = Number(usd) || 0;
  if (language === "bn") return `৳${bnNumber.format(Math.round(n * USD_TO_BDT))}`;
  return `$${n.toLocaleString("en-US", {
    minimumFractionDigits: opts.cents ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
};

/** Plain US dollar text, shown next to taka where the customer is actually charged. */
export const formatUsd = (usd: number) =>
  `$${(Number(usd) || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

/** Converts "$" amounts inside free text (e.g. AI cost lines like "$65 - $200"). */
export const convertMoneyText = (text: string, language: string): string =>
  language === "bn"
    ? text.replace(/\$\s?(\d[\d,]*(?:\.\d+)?)/g, (_m, num: string) => formatMoney(Number(num.replace(/,/g, "")), "bn"))
    : text;

export function useMoney() {
  const { language } = useLanguage();
  return {
    isTaka: language === "bn",
    money: (usd: number, opts?: { cents?: boolean }) => formatMoney(usd, language, opts),
    moneyText: (text: string) => convertMoneyText(text, language),
    usd: formatUsd,
  };
}
