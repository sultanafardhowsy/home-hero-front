"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import ListingCard from "@/components/listing/ListingCard";
import { useLanguage } from "@/components/language-provider";
import { useI18n } from "@/lib/i18n";
import { USD_TO_BDT, useMoney } from "@/lib/money";
import { ApiError, apiFetch, Category, ListingSearchResult } from "@/lib/api";

const PAGE_SIZE = 12;
type FilterKey = "q" | "category" | "area" | "minPrice" | "maxPrice" | "verified" | "sort" | "page";

/**
 * Public search. Filters live in the URL (?q=&category=&area=&minPrice=&maxPrice=
 * &verified=1&sort=&page=) so results can be shared and bookmarked. Prices in the
 * URL are US dollars; in Bangla the price boxes take taka.
 */
function SearchContent() {
  const { t } = useLanguage();
  const i = useI18n();
  const { isTaka } = useMoney();
  const router = useRouter();
  const params = useSearchParams();
  const query = params.toString();

  const [categories, setCategories] = useState<Category[]>([]);
  const [result, setResult] = useState<{ key: string; data: ListingSearchResult } | null>(null);
  const [error, setError] = useState<{ key: string; message: string } | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  // Text boxes are edited locally and applied on submit.
  const [q, setQ] = useState(params.get("q") || "");
  const [area, setArea] = useState(params.get("area") || "");
  const toLocal = (usd: string | null) => (usd ? String(isTaka ? Math.round(Number(usd) * USD_TO_BDT) : Number(usd)) : "");
  const [minPrice, setMinPrice] = useState(toLocal(params.get("minPrice")));
  const [maxPrice, setMaxPrice] = useState(toLocal(params.get("maxPrice")));

  useEffect(() => {
    apiFetch<Category[]>("/api/categories", { auth: false }).then(setCategories).catch(() => undefined);
  }, []);

  useEffect(() => {
    const api = new URLSearchParams(query);
    api.set("limit", String(PAGE_SIZE));
    if (!api.get("sort")) api.set("sort", "rating");
    apiFetch<ListingSearchResult>(`/api/listings?${api.toString()}`, { auth: false })
      .then((data) => setResult({ key: query, data }))
      .catch((e) => setError({ key: query, message: (e as ApiError).message }));
  }, [query]);

  const data = result?.key === query ? result.data : null;
  const loadError = error?.key === query ? error.message : null;
  const loading = !data && !loadError;

  /** Updates the URL with new filters (and back to page 1 unless a page is given). */
  const apply = (changes: Partial<Record<FilterKey, string>>) => {
    const next = new URLSearchParams(query);
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!("page" in changes)) next.delete("page");
    router.push(`/search${next.toString() ? `?${next}` : ""}`, { scroll: "page" in changes });
  };

  const toUsd = (local: string) => {
    const n = Number(local);
    if (!local || !Number.isFinite(n) || n < 0) return "";
    return String(isTaka ? Math.round((n / USD_TO_BDT) * 100) / 100 : n);
  };

  const submitText = (e: React.FormEvent) => {
    e.preventDefault();
    apply({ q: q.trim(), area: area.trim(), minPrice: toUsd(minPrice), maxPrice: toUsd(maxPrice) });
  };

  const clear = () => {
    setQ("");
    setArea("");
    setMinPrice("");
    setMaxPrice("");
    router.push("/search");
  };

  const page = Number(params.get("page")) || 1;
  const currency = isTaka ? "৳" : "$";
  const selectCls =
    "w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-teal-500";

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{t.pub.searchTitle}</h1>
          <p className="mt-2 text-slate-600">{t.pub.searchSubtitle}</p>
        </div>

        <form onSubmit={submitText} className="flex flex-col gap-2 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input aria-label={t.pub.search} className="pl-9" placeholder={t.pub.heroSearchPlaceholder} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Input aria-label={t.pub.serviceArea} className="sm:w-56" placeholder={t.pub.areaPlaceholder} value={area} onChange={(e) => setArea(e.target.value)} />
          <Button type="submit" className="bg-teal-600 font-semibold text-white hover:bg-teal-700">
            {t.pub.search}
          </Button>
          <Button type="button" variant="outline" className="md:hidden" onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters}>
            <SlidersHorizontal className="h-4 w-4" /> {t.pub.filters}
          </Button>
        </form>

        <div className="grid gap-6 md:grid-cols-[240px_1fr]">
          <aside className={`${showFilters ? "block" : "hidden"} space-y-5 self-start rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 md:block`}>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">{t.servicesExtra.category}</span>
              <select className={selectCls} value={params.get("category") || ""} onChange={(e) => apply({ category: e.target.value })}>
                <option value="">{t.pub.allCategories}</option>
                {categories.map((c) => (
                  <option key={c._id} value={c.key}>
                    {c.icon} {i.categoryName(c)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">{t.pub.sortBy}</span>
              <select className={selectCls} value={params.get("sort") || "rating"} onChange={(e) => apply({ sort: e.target.value === "rating" ? "" : e.target.value })}>
                <option value="rating">{t.pub.sortRating}</option>
                <option value="price">{t.pub.sortPriceLow}</option>
                <option value="-price">{t.pub.sortPriceHigh}</option>
                <option value="newest">{t.pub.sortNewest}</option>
              </select>
            </label>

            <form onSubmit={submitText} className="space-y-1.5">
              <span className="text-sm font-medium text-slate-700">
                {t.pub.minPrice} / {t.pub.maxPrice} ({currency})
              </span>
              <div className="flex items-center gap-2">
                <Input aria-label={t.pub.minPrice} type="number" min={0} inputMode="numeric" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} />
                <span className="text-slate-400">–</span>
                <Input aria-label={t.pub.maxPrice} type="number" min={0} inputMode="numeric" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
              </div>
              <Button type="submit" variant="outline" size="sm" className="w-full">
                {t.pub.search}
              </Button>
            </form>

            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                className="h-4 w-4 accent-teal-600"
                checked={params.get("verified") === "1"}
                onChange={(e) => apply({ verified: e.target.checked ? "1" : "" })}
              />
              {t.pub.verifiedOnly}
            </label>

            <button type="button" onClick={clear} className="text-sm font-medium text-teal-700 hover:underline">
              {t.pub.clearFilters}
            </button>
          </aside>

          <section aria-live="polite" className="space-y-4">
            {loadError && <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{loadError}</p>}
            {data && (
              <p className="text-sm text-slate-600">
                {data.total === 1 ? t.pub.resultsCountOne : t.pub.resultsCount.replace("{n}", i.num(data.total))}
              </p>
            )}

            {loading ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, k) => (
                  <div key={k} className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
                    <Skeleton className="aspect-[4/3] w-full" />
                    <div className="space-y-2 p-4">
                      <Skeleton className="h-5 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : data && data.listings.length === 0 ? (
              <div className="rounded-2xl bg-white p-10 text-center ring-1 ring-slate-200">
                <p className="text-slate-600">{t.pub.noResults}</p>
                <Button variant="outline" className="mt-4" onClick={clear}>
                  {t.pub.clearFilters}
                </Button>
              </div>
            ) : (
              data && (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {data.listings.map((l) => (
                    <ListingCard key={l._id} listing={l} />
                  ))}
                </div>
              )
            )}

            {data && data.totalPages > 1 && (
              <nav className="flex items-center justify-center gap-3 pt-4" aria-label="Pagination">
                <Button variant="outline" disabled={page <= 1} onClick={() => apply({ page: String(page - 1) })}>
                  {t.pub.prev}
                </Button>
                <span className="text-sm text-slate-600">
                  {t.pub.pageOf.replace("{page}", i.num(page)).replace("{total}", i.num(data.totalPages))}
                </span>
                <Button variant="outline" disabled={page >= data.totalPages} onClick={() => apply({ page: String(page + 1) })}>
                  {t.pub.next}
                </Button>
              </nav>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <SearchContent />
    </Suspense>
  );
}
