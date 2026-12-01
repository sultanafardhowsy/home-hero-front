/**
 * Centralised API base URL for all fetch calls.
 * Set NEXT_PUBLIC_API_URL in .env.local for local dev,
 * or in your hosting provider's environment settings for production.
 */
import { translateServerMessage } from "@/lib/i18n";

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

/**
 * Live features (chat, instant notifications) need a long-running server with socket.io.
 * Set NEXT_PUBLIC_REALTIME=false when the API runs on serverless hosting such as Vercel.
 */
export const REALTIME_ENABLED = process.env.NEXT_PUBLIC_REALTIME !== "false";

/**
 * Convenience wrapper — builds a full API path.
 * Usage: apiUrl("/api/auth/login")
 */
export const apiUrl = (path: string): string =>
  `${API_BASE}${path}`;

export interface StoredUser {
  _id: string;
  name: string;
  email: string;
  role: "customer" | "provider" | "admin";
  token: string;
}

/** The logged-in user saved by the login/register pages, or null. */
export const getStoredUser = (): StoredUser | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("user");
    return raw ? (JSON.parse(raw) as StoredUser) : null;
  } catch {
    localStorage.removeItem("user");
    return null;
  }
};

/**
 * The server rejected our login token (expired, password changed, signed out
 * everywhere, or suspended): forget it and send the user to the login page.
 */
const endSession = () => {
  if (typeof window === "undefined") return;
  localStorage.removeItem("user");
  // A full page load (not router navigation) so no signed-in state survives anywhere.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  if (!window.location.pathname.startsWith("/login")) window.location.assign(`${window.location.origin}/login?expired=1`); // full reload clears all state
};

/** The language picked in the Language menu (saved in localStorage). */
const currentLanguage = () => (typeof window !== "undefined" && localStorage.getItem("lang")) || "en";

/** Error thrown by apiFetch. `code` is set for errors like UPGRADE_REQUIRED. */
export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/**
 * fetch() for the Home Hero API: adds the JSON headers and the login token,
 * parses the response, and throws an ApiError with the server's message on failure.
 * Usage: const data = await apiFetch<Booking[]>("/api/bookings")
 */
export async function apiFetch<T = unknown>(
  path: string,
  options: { method?: string; body?: unknown; auth?: boolean } = {}
): Promise<T> {
  const { method = "GET", body, auth = true } = options;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = auth ? getStoredUser()?.token : undefined;
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(apiUrl(path), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(translateServerMessage("Cannot reach the server. Please make sure the backend is running.", currentLanguage()), 0);
  }

  const text = await res.text();
  let data: { message?: string; code?: string } | null = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (res.status === 401 && token) endSession();
  if (!res.ok) {
    throw new ApiError(
      translateServerMessage(data?.message || res.statusText || "Request failed", currentLanguage()),
      res.status,
      data?.code
    );
  }
  return data as T;
}

/** Friendly, translated message for an AI request that failed. */
export const aiErrorMessage = (
  err: unknown,
  t: { notConfigured: string; busy: string; failed: string }
): string => {
  const e = err as ApiError;
  if (e?.code === "AI_NOT_CONFIGURED") return t.notConfigured;
  if (e?.status === 429) return t.busy;
  if (e?.status === 400 && e.message) return e.message;
  if (e?.status === 0 && e.message) return e.message;
  return t.failed;
};

/** Shared booking shape returned by /api/bookings. */
export type BookingStatus =
  | "Pending"
  | "Accepted"
  | "Paid"
  | "On the Way"
  | "In Progress"
  | "Awaiting Confirmation"
  | "Disputed"
  | "Completed"
  | "Cancelled";

export const STATUS_STYLES: Record<BookingStatus, string> = {
  Pending: "bg-amber-50 text-amber-700 border-amber-300",
  Accepted: "bg-blue-50 text-blue-700 border-blue-300",
  Paid: "bg-purple-50 text-purple-700 border-purple-300",
  "On the Way": "bg-indigo-50 text-indigo-700 border-indigo-300",
  "In Progress": "bg-violet-50 text-violet-700 border-violet-300",
  "Awaiting Confirmation": "bg-lime-50 text-lime-700 border-lime-300",
  Disputed: "bg-orange-50 text-orange-700 border-orange-300",
  Completed: "bg-green-50 text-green-700 border-green-300",
  Cancelled: "bg-red-50 text-red-700 border-red-300",
};

export type PaymentStatus = "unpaid" | "paid" | "partially_refunded" | "refunded";

/** A provider's working day (0 = Sunday), times in "HH:MM". */
export interface WorkingDay { day: number; start: string; end: string }

export interface Slot { time: string; available: boolean }

/** Cancellation and confirmation rules from /api/bookings/policy. */
export interface BookingPolicy { freeCancelHours: number; lateCancelRefundPercent: number; autoConfirmHours: number }

export interface CancellationQuote { canCancel: boolean; refundPercent: number; refundAmount: number; freeCancelUntil: string | null }

/** Uploads one file as multipart/form-data (e.g. a service photo). */
export async function apiUpload<T = unknown>(path: string, file: File, field = "image", extra: Record<string, string> = {}): Promise<T> {
  const form = new FormData();
  for (const [k, v] of Object.entries(extra)) form.append(k, v);
  form.append(field, file);
  const token = getStoredUser()?.token;
  let res: Response;
  try {
    res = await fetch(apiUrl(path), {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
  } catch {
    throw new ApiError(translateServerMessage("Cannot reach the server. Please make sure the backend is running.", currentLanguage()), 0);
  }
  const data = await res.json().catch(() => null);
  if (res.status === 401 && token) endSession();
  if (!res.ok) {
    throw new ApiError(translateServerMessage(data?.message || "Request failed", currentLanguage()), res.status, data?.code);
  }
  return data as T;
}

// ---------- Marketplace types (Phase A) ----------

export interface Category {
  _id: string;
  key: string;
  name: string;
  nameBn?: string;
  description?: string;
  descriptionBn?: string;
  icon?: string;
  listingCount?: number;
}

export interface ListingProvider {
  _id: string;
  businessName: string;
  rating?: number;
  reviewCount?: number;
  serviceArea?: string;
  plan?: string;
  verified?: boolean;
  user?: { name: string };
}

export type ListingStatus = "active" | "paused" | "draft" | "blocked";

/** A service published by a provider. */
export interface Listing {
  _id: string;
  provider: ListingProvider | string;
  category: Category;
  title: string;
  description?: string;
  price: number;
  priceUnit: "hour" | "job";
  images: string[];
  serviceArea?: string;
  status: ListingStatus;
  pausedReason?: "provider" | "plan_limit" | "admin";
}

/** A review as shown on public pages (short customer name only). */
export interface PublicReview {
  _id: string;
  rating: number;
  comment?: string;
  reply?: string;
  serviceTitle?: string | null;
  listing?: string | null;
  customerName: string;
  createdAt: string;
}

/** GET /api/providers/:id — a provider's public profile with their active services. */
export interface PublicProvider extends ListingProvider {
  bio?: string;
  experience?: string;
  availability?: boolean;
  createdAt?: string;
  completedJobs?: number;
  listings: Listing[];
}

// ---------- Phase D: approval and disputes ----------

export type ApprovalStatus = "draft" | "pending" | "approved" | "rejected";
export type DocumentKind = "national_id" | "trade_license" | "certificate" | "other";
export interface ProviderDocument { _id: string; kind: DocumentKind; contentType?: string; size?: number; uploadedAt: string }
export interface Approval {
  approvalStatus: ApprovalStatus;
  approvalNote?: string | null;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  documents: ProviderDocument[];
}

export type DisputeReason = "not_done" | "poor_quality" | "no_show" | "damage" | "overcharged" | "other";
export interface Dispute {
  _id: string;
  booking: string;
  reason: DisputeReason;
  description: string;
  providerResponse?: string;
  status: "open" | "resolved";
  outcome?: "release" | "refund";
  refundPercent?: number;
  adminNote?: string;
  createdAt: string;
  resolvedAt?: string;
}

/** Opens a private file (e.g. a provider document) that needs the login token. */
export async function openPrivateFile(path: string) {
  const win = window.open("", "_blank"); // opened now so pop-up blockers allow it
  try {
    const token = getStoredUser()?.token;
    const res = await fetch(apiUrl(path), { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!res.ok) throw new Error(String(res.status));
    const url = URL.createObjectURL(await res.blob());
    if (win) win.location.href = url;
    else window.location.href = url;
  } catch (e) {
    win?.close();
    throw e;
  }
}

export interface ListingSearchResult { listings: Listing[]; page: number; totalPages: number; total: number }

/** How many services the provider may have active on their plan. */
export interface Entitlement {
  plan: string;
  planName: string;
  limit: number | null; // null = unlimited
  activeCount: number;
  canActivateMore: boolean;
}

export interface Plan {
  _id: string;
  key: string;
  name: string;
  nameBn?: string;
  priceMonthly: number;
  serviceLimit: number | null;
}

/** What a booking was for, copied when it was made. */
export interface BookingSnapshot {
  title?: string;
  categoryKey?: string;
  categoryName?: string;
  price?: number;
  priceUnit?: "hour" | "job";
}
