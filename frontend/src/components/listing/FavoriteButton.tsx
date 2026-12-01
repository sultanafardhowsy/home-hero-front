"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { apiFetch, StoredUser } from "@/lib/api";

// One shared copy of the customer's saved ids per page load, so a page full of
// cards makes a single request.
let savedIds: Promise<Set<string>> | null = null;
let savedFor: string | null = null;
const loadSaved = (token: string) => {
  if (!savedIds || savedFor !== token) {
    savedFor = token;
    savedIds = apiFetch<string[]>("/api/favorites/ids").then((ids) => new Set(ids)).catch(() => new Set<string>());
  }
  return savedIds;
};

const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};
const readUser = () => localStorage.getItem("user");
const parseUser = (raw: string | null): StoredUser | null => {
  try {
    return raw ? (JSON.parse(raw) as StoredUser) : null;
  } catch {
    return null;
  }
};

/** Heart that saves a service for later. Customers only; others are asked to log in. */
export default function FavoriteButton({ listingId, className = "", onChange }: { listingId: string; className?: string; onChange?: (saved: boolean) => void }) {
  const { t } = useLanguage();
  const router = useRouter();
  const user = parseUser(useSyncExternalStore(subscribe, readUser, () => null));
  const [state, setState] = useState<{ id: string; saved: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const isCustomer = user?.role === "customer";
  const token = user?.token;
  useEffect(() => {
    if (!isCustomer || !token) return;
    let stale = false;
    loadSaved(token).then((ids) => {
      if (!stale) setState({ id: listingId, saved: ids.has(listingId) });
    });
    return () => {
      stale = true;
    };
  }, [isCustomer, token, listingId]);

  // Providers and admins don't save services.
  if (user && !isCustomer) return null;
  const saved = state?.id === listingId && state.saved;

  const toggle = async (e: React.MouseEvent) => {
    // The heart sits on top of a link to the service.
    e.preventDefault();
    e.stopPropagation();
    if (!user || !token) {
      router.push("/login");
      return;
    }
    setBusy(true);
    try {
      await apiFetch(`/api/favorites/${listingId}`, { method: saved ? "DELETE" : "POST" });
      const ids = await loadSaved(token);
      if (saved) ids.delete(listingId);
      else ids.add(listingId);
      setState({ id: listingId, saved: !saved });
      onChange?.(!saved);
    } catch {
      // Leave the heart as it was.
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={saved}
      aria-label={saved ? t.ext.unsave : t.ext.save}
      title={saved ? t.ext.unsave : t.ext.save}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-sm ring-1 ring-slate-200 transition hover:scale-110 disabled:opacity-60 ${className}`}
    >
      <Heart className={`h-4.5 w-4.5 ${saved ? "fill-rose-500 text-rose-500" : "text-slate-600"}`} />
    </button>
  );
}
