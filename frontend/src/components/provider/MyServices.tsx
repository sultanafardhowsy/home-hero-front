"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Crown, ImagePlus, Layers, Pause, Pencil, Play, Plus, Trash2, X } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { ApiError, apiFetch, apiUpload, Category, Entitlement, Listing } from "@/lib/api";
import { useMoney } from "@/lib/money";
import { useI18n } from "@/lib/i18n";
import { EmptyState, Notice, NoticeKind, Panel, RowButton, Tile } from "@/components/dashboard/ui";

interface FormState {
  category: string;
  title: string;
  description: string;
  price: string;
  priceUnit: "hour" | "job";
  serviceArea: string;
}

const emptyForm = (area = ""): FormState => ({
  category: "",
  title: "",
  description: "",
  price: "",
  priceUnit: "hour",
  serviceArea: area,
});

const STATUS_STYLE: Record<string, string> = {
  active: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30",
  paused: "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
  draft: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30",
  blocked: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30",
};

/** Provider's own services: create, edit, photos, pause/activate, delete, plan usage. */
export default function MyServices({
  defaultArea,
  onChange,
}: {
  defaultArea?: string;
  onChange?: (entitlement: Entitlement, listings: Listing[]) => void;
}) {
  const { t } = useLanguage();
  const s = t.svc;
  const { money } = useMoney();
  const i = useI18n();
  const [listings, setListings] = useState<Listing[]>([]);
  const [entitlement, setEntitlement] = useState<Entitlement | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [editing, setEditing] = useState<Listing | "new" | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm(defaultArea));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: NoticeKind; text: string; upgrade?: boolean } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<{ listings: Listing[]; entitlement: Entitlement }>("/api/listings/mine");
      setListings(data.listings);
      setEntitlement(data.entitlement);
      onChange?.(data.entitlement, data.listings);
    } catch (e) {
      setNotice({ kind: "error", text: (e as ApiError).message });
    }
  }, [onChange]);

  useEffect(() => {
    load();
    apiFetch<Category[]>("/api/categories", { auth: false }).then(setCategories).catch(() => undefined);
  }, [load]);

  const showError = (e: unknown) => {
    const err = e as ApiError;
    setNotice({ kind: "error", text: err.message, upgrade: err.code === "UPGRADE_REQUIRED" });
  };

  const openNew = () => {
    setEditing("new");
    setForm(emptyForm(defaultArea));
    setNotice(null);
  };
  const openEdit = (l: Listing) => {
    setEditing(l);
    setForm({
      category: l.category?._id || "",
      title: l.title,
      description: l.description || "",
      price: String(l.price),
      priceUnit: l.priceUnit,
      serviceArea: l.serviceArea || "",
    });
    setNotice(null);
  };

  const save = async (publish: boolean) => {
    setBusy(true);
    try {
      const body = { ...form, price: Number(form.price) };
      if (editing === "new") {
        await apiFetch("/api/listings", { method: "POST", body: { ...body, publish } });
      } else if (editing) {
        await apiFetch(`/api/listings/${editing._id}`, { method: "PATCH", body });
      }
      setEditing(null);
      setNotice({ kind: "success", text: s.saved });
      await load();
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (l: Listing, status: "active" | "paused") => {
    setBusy(true);
    try {
      await apiFetch(`/api/listings/${l._id}/status`, { method: "PATCH", body: { status } });
      setNotice(null);
      await load();
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (l: Listing) => {
    if (!confirm(s.confirmDelete)) return;
    setBusy(true);
    try {
      await apiFetch(`/api/listings/${l._id}`, { method: "DELETE" });
      setNotice({ kind: "success", text: s.deleted });
      if (editing && editing !== "new" && editing._id === l._id) setEditing(null);
      await load();
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  };

  const uploadPhoto = async (file: File) => {
    if (!editing || editing === "new") return;
    setBusy(true);
    try {
      const updated = await apiUpload<Listing>(`/api/listings/${editing._id}/images`, file);
      setEditing({ ...editing, images: updated.images });
      await load();
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const removePhoto = async (url: string) => {
    if (!editing || editing === "new") return;
    setBusy(true);
    try {
      const updated = await apiFetch<Listing>(`/api/listings/${editing._id}/images`, { method: "DELETE", body: { url } });
      setEditing({ ...editing, images: updated.images });
      await load();
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  };

  const usageText = entitlement
    ? (entitlement.limit === null ? s.usageUnlimited : s.usage)
        .replace("{active}", i.num(entitlement.activeCount))
        .replace("{limit}", i.num(entitlement.limit ?? 0))
    : "";
  const usagePct = entitlement && entitlement.limit ? Math.min(100, (entitlement.activeCount / entitlement.limit) * 100) : 0;

  const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100";
  const labelCls = "text-sm font-medium text-slate-700 dark:text-slate-300";
  const canSave = form.category && form.title.trim() && form.price !== "" && Number(form.price) >= 0;

  return (
    <Panel
      icon={Layers}
      title={s.myServices}
      subtitle={usageText}
      action={
        editing ? undefined : (
          <RowButton onClick={openNew} disabled={busy}>
            <Plus className="h-4 w-4" /> {s.addService}
          </RowButton>
        )
      }
    >
      <div className="space-y-5">
        {entitlement && entitlement.limit !== null && (
          <div className="space-y-2">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all ${entitlement.canActivateMore ? "bg-teal-500" : "bg-amber-500"}`}
                style={{ width: `${usagePct}%` }}
              />
            </div>
            {!entitlement.canActivateMore && (
              <div className="flex flex-col gap-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200 sm:flex-row sm:items-center dark:bg-amber-500/10 dark:text-amber-200 dark:ring-amber-500/30">
                <Crown className="h-5 w-5 shrink-0 text-amber-500" />
                <span className="flex-1">{s.limitReached}</span>
                <Link href="/pricing" className="rounded-lg bg-amber-400 px-3 py-1.5 font-semibold text-amber-950 hover:bg-amber-300">
                  {s.upgrade}
                </Link>
              </div>
            )}
          </div>
        )}

        {notice && (
          <div className="space-y-2">
            <Notice kind={notice.kind} text={notice.text} onClose={() => setNotice(null)} />
            {notice.upgrade && (
              <Link href="/pricing" className="inline-block text-sm font-semibold text-teal-700 hover:underline dark:text-teal-300">
                {s.upgrade} →
              </Link>
            )}
          </div>
        )}

        {editing && (
          <div className="space-y-4 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200 dark:bg-slate-800/40 dark:ring-slate-700">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 dark:text-white">{editing === "new" ? s.addService : s.editService}</h3>
              <button type="button" onClick={() => setEditing(null)} aria-label={s.cancel} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-1.5">
                <span className={labelCls}>{s.category} *</span>
                <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  <option value="">{s.chooseCategory}</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.icon} {i.categoryName(c)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1.5">
                <span className={labelCls}>{s.title} *</span>
                <input className={inputCls} maxLength={100} placeholder={s.titlePlaceholder} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </label>
              <label className="space-y-1.5">
                <span className={labelCls}>{s.price} *</span>
                <div className="flex gap-2">
                  <input className={inputCls} type="number" min={0} step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
                  <select className={`${inputCls} w-40`} value={form.priceUnit} onChange={(e) => setForm({ ...form, priceUnit: e.target.value as "hour" | "job" })}>
                    <option value="hour">{s.perHour}</option>
                    <option value="job">{s.perJob}</option>
                  </select>
                </div>
                {i.bn && Number(form.price) > 0 && <span className="text-xs text-slate-500">≈ {money(Number(form.price))}</span>}
              </label>
              <label className="space-y-1.5">
                <span className={labelCls}>{s.area}</span>
                <input className={inputCls} maxLength={120} placeholder={t.flow.serviceAreaPlaceholder} value={form.serviceArea} onChange={(e) => setForm({ ...form, serviceArea: e.target.value })} />
              </label>
              <label className="space-y-1.5 md:col-span-2">
                <span className={labelCls}>{s.description}</span>
                <textarea className={inputCls} rows={3} maxLength={2000} placeholder={s.descriptionPlaceholder} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </label>
            </div>

            {editing !== "new" && (
              <div className="space-y-2">
                <span className={labelCls}>{s.photos}</span>
                <div className="flex flex-wrap gap-3">
                  {editing.images.map((url) => (
                    <div key={url} className="group relative h-20 w-20 overflow-hidden rounded-lg ring-1 ring-slate-200 dark:ring-slate-700">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt="" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removePhoto(url)}
                        aria-label={s.removePhoto}
                        className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white opacity-0 transition group-hover:opacity-100 focus:opacity-100"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                  {editing.images.length < 5 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => fileRef.current?.click()}
                      className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-teal-200 text-xs text-teal-700 hover:bg-teal-50 disabled:opacity-50 dark:border-teal-500/30 dark:text-teal-300"
                    >
                      <ImagePlus className="h-5 w-5" />
                      {busy ? s.uploading : s.addPhoto}
                    </button>
                  )}
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && uploadPhoto(e.target.files[0])}
                />
                <p className="text-xs text-slate-500 dark:text-slate-400">{s.photoHint}</p>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {editing === "new" ? (
                <>
                  <RowButton onClick={() => save(true)} disabled={busy || !canSave}>{s.publishNow}</RowButton>
                  <RowButton variant="outline" onClick={() => save(false)} disabled={busy || !canSave}>{s.saveDraft}</RowButton>
                </>
              ) : (
                <RowButton onClick={() => save(true)} disabled={busy || !canSave}>{s.save}</RowButton>
              )}
              <RowButton variant="ghost" onClick={() => setEditing(null)}>{s.cancel}</RowButton>
            </div>
          </div>
        )}

        {listings.length === 0 && !editing ? (
          <EmptyState
            icon={Layers}
            title={s.noServices}
            text={s.noServicesText}
            action={<RowButton onClick={openNew}><Plus className="h-4 w-4" /> {s.addService}</RowButton>}
          />
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {listings.map((l) => (
              <li key={l._id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  {l.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={l.images[0]} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                  ) : (
                    <Tile>{l.category?.icon || "🛠️"}</Tile>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900 dark:text-white">{l.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {i.categoryName(l.category)} · {money(l.price)} {l.priceUnit === "hour" ? s.perHour : s.perJob}
                    </p>
                    <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${STATUS_STYLE[l.status]}`}>
                      {l.status === "paused" && l.pausedReason === "plan_limit" ? s.pausedByPlan : s.status[l.status]}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {l.status !== "blocked" && (
                    <RowButton variant="outline" onClick={() => openEdit(l)} disabled={busy}>
                      <Pencil className="h-4 w-4" /> {s.editService}
                    </RowButton>
                  )}
                  {l.status === "active" && (
                    <RowButton variant="outline" onClick={() => setStatus(l, "paused")} disabled={busy}>
                      <Pause className="h-4 w-4" /> {s.pause}
                    </RowButton>
                  )}
                  {(l.status === "paused" || l.status === "draft") && (
                    <RowButton onClick={() => setStatus(l, "active")} disabled={busy}>
                      <Play className="h-4 w-4" /> {s.activate}
                    </RowButton>
                  )}
                  <RowButton variant="danger" onClick={() => remove(l)} disabled={busy}>
                    <Trash2 className="h-4 w-4" /> {s.delete}
                  </RowButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}
