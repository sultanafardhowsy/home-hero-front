"use client";

import { Star } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useI18n } from "@/lib/i18n";
import { PublicReview } from "@/lib/api";

export function Stars({ value, size = "h-4 w-4" }: { value: number; size?: string }) {
  return (
    <span className="inline-flex" aria-label={`${value} / 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`${size} ${n <= Math.round(value) ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />
      ))}
    </span>
  );
}

/** Public reviews, newest first, with the provider's reply under each one. */
export default function ReviewList({ reviews, showService = false }: { reviews: PublicReview[]; showService?: boolean }) {
  const { t } = useLanguage();
  const i = useI18n();
  if (!reviews.length) return <p className="text-sm text-slate-500">{t.pub.noReviews}</p>;
  return (
    <ul className="divide-y divide-slate-100">
      {reviews.map((r) => (
        <li key={r._id} className="space-y-2 py-4 first:pt-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Stars value={r.rating} />
            <span className="text-sm font-medium text-slate-900">{r.customerName}</span>
            <span className="text-xs text-slate-500">{i.date(r.createdAt)}</span>
          </div>
          {showService && r.serviceTitle && <p className="text-xs font-medium text-teal-700">{r.serviceTitle}</p>}
          {r.comment && <p className="text-sm leading-relaxed text-slate-700">{r.comment}</p>}
          {r.reply && (
            <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700 ring-1 ring-slate-100">
              <p className="mb-1 text-xs font-semibold text-slate-500">{t.pub.providerReply}</p>
              {r.reply}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
