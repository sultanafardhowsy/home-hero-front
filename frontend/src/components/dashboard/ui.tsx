"use client";

import type { LucideIcon } from "lucide-react";
import { Loader2, X } from "lucide-react";
import type { BookingStatus } from "@/lib/api";
import { useLanguage } from "@/components/language-provider";

/*
 * Shared building blocks for the customer, provider and admin dashboards.
 * They follow the homepage look (teal brand, rounded-2xl cards, tinted icon tiles)
 * and carry explicit dark-mode colors so text never ends up white-on-white.
 */

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex-1 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">{children}</div>
    </div>
  );
}

export function DashboardLoading({ label }: { label: string }) {
  return (
    <div className="flex-1 min-h-[60vh] bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
      <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

/** Teal gradient welcome banner at the top of every dashboard. */
export function HeroBanner({
  initials,
  eyebrow,
  title,
  subtitle,
  badges,
  actions,
}: {
  initials?: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  badges?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-600 via-teal-700 to-emerald-800 text-white shadow-xl shadow-teal-900/10">
      {/* decorative shapes */}
      <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10" />
      <div className="pointer-events-none absolute right-32 -bottom-24 h-56 w-56 rounded-full bg-emerald-400/20" />
      <div className="pointer-events-none absolute left-1/3 -top-10 h-32 w-32 rounded-full bg-teal-300/10" />

      <div className="relative flex flex-col gap-6 p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-5">
          {initials && (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-2xl font-bold ring-1 ring-white/30 backdrop-blur-sm">
              {initials}
            </div>
          )}
          <div className="space-y-1">
            {eyebrow && <p className="text-xs font-semibold uppercase tracking-widest text-teal-100/90">{eyebrow}</p>}
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{title}</h1>
            {subtitle && <p className="text-teal-50/90">{subtitle}</p>}
            {badges && <div className="flex flex-wrap gap-2 pt-2">{badges}</div>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </section>
  );
}

/** Small pill used inside the banner. */
export function BannerBadge({ children, tone = "light" }: { children: React.ReactNode; tone?: "light" | "gold" | "sky" }) {
  const tones = {
    light: "bg-white/15 text-white ring-white/25",
    gold: "bg-amber-300 text-amber-950 ring-amber-200",
    sky: "bg-white text-teal-800 ring-white",
  };
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ring-1", tones[tone])}>
      {children}
    </span>
  );
}

/** Banner button: solid white (primary) or glassy outline (secondary). */
export function BannerButton({
  children,
  onClick,
  disabled,
  variant = "primary",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "gold";
}) {
  const styles = {
    // Light mint, like the homepage's teal-50 tiles and language pill.
    primary: "bg-teal-50 text-teal-800 ring-1 ring-teal-200 hover:bg-white shadow-md",
    secondary: "bg-white/10 text-white ring-1 ring-white/30 hover:bg-white/20",
    gold: "bg-amber-400 text-amber-950 hover:bg-amber-300 shadow-md",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cx(
        "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed",
        styles[variant]
      )}
    >
      {children}
    </button>
  );
}

// Every decorative tone uses the homepage palette (teal / emerald / cyan shades),
// so cards look like the homepage's tinted service tiles. Rose stays for cancellations.
const TONES = {
  teal: { tile: "bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-300", bar: "from-teal-400 to-teal-600" },
  emerald: { tile: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300", bar: "from-emerald-400 to-emerald-600" },
  blue: { tile: "bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-200", bar: "from-teal-500 to-teal-700" },
  violet: { tile: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-200", bar: "from-emerald-500 to-teal-600" },
  amber: { tile: "bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-300", bar: "from-teal-300 to-emerald-500" },
  sky: { tile: "bg-cyan-50 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300", bar: "from-cyan-400 to-teal-500" },
  rose: { tile: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300", bar: "from-rose-400 to-rose-600" },
  slate: { tile: "bg-slate-100 text-slate-600 dark:bg-slate-500/15 dark:text-slate-300", bar: "from-slate-300 to-slate-500" },
} as const;

export type Tone = keyof typeof TONES;

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = "teal",
}: {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: Tone;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900">
      <div className={cx("absolute inset-x-0 top-0 h-1 bg-gradient-to-r opacity-80", TONES[tone].bar)} />
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{value}</p>
        </div>
        <div className={cx("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-110", TONES[tone].tile)}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {hint && <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">{hint}</div>}
    </div>
  );
}

/** White rounded section with an icon + title header. */
export function Panel({
  icon: Icon,
  title,
  subtitle,
  action,
  tone = "teal",
  children,
  className,
  bodyClassName,
}: {
  icon?: LucideIcon;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cx("rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900", className)}>
      <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
          {Icon && (
            <div className={cx("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", TONES[tone].tile)}>
              <Icon className="h-4 w-4" />
            </div>
          )}
          <div>
            <h2 className="font-bold text-slate-900 dark:text-white">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
        </div>
        {action}
      </header>
      <div className={cx("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

const STATUS_PILL: Record<BookingStatus, { cls: string; dot: string }> = {
  Pending: { cls: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30", dot: "bg-amber-500" },
  Accepted: { cls: "bg-teal-50 text-teal-700 ring-teal-200 dark:bg-teal-500/10 dark:text-teal-300 dark:ring-teal-500/30", dot: "bg-teal-500" },
  Paid: { cls: "bg-cyan-50 text-cyan-700 ring-cyan-200 dark:bg-cyan-500/10 dark:text-cyan-300 dark:ring-cyan-500/30", dot: "bg-cyan-500" },
  "On the Way": { cls: "bg-teal-50 text-teal-800 ring-teal-300 dark:bg-teal-500/10 dark:text-teal-200 dark:ring-teal-500/40", dot: "bg-teal-500 animate-pulse" },
  "In Progress": { cls: "bg-cyan-50 text-cyan-800 ring-cyan-300 dark:bg-cyan-500/10 dark:text-cyan-200 dark:ring-cyan-500/40", dot: "bg-cyan-500 animate-pulse" },
  "Awaiting Confirmation": { cls: "bg-lime-50 text-lime-800 ring-lime-300 dark:bg-lime-500/10 dark:text-lime-200 dark:ring-lime-500/40", dot: "bg-lime-500 animate-pulse" },
  Disputed: { cls: "bg-orange-50 text-orange-800 ring-orange-300 dark:bg-orange-500/10 dark:text-orange-200 dark:ring-orange-500/40", dot: "bg-orange-500" },
  Completed: { cls: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30", dot: "bg-emerald-500" },
  Cancelled: { cls: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30", dot: "bg-rose-500" },
};

export function StatusPill({ status, label }: { status: BookingStatus; label?: string }) {
  const s = STATUS_PILL[status] || STATUS_PILL.Pending;
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 whitespace-nowrap", s.cls)}>
      <span className={cx("h-1.5 w-1.5 rounded-full", s.dot)} />
      {label || status}
    </span>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: LucideIcon;
  title: string;
  text?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-4">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-300">
        <Icon className="h-7 w-7" />
      </div>
      <p className="font-semibold text-slate-800 dark:text-slate-100">{title}</p>
      {text && <p className="mt-1 max-w-xs text-sm text-slate-500 dark:text-slate-400">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export type NoticeKind = "info" | "success" | "error";

export function Notice({ kind, text, onClose }: { kind: NoticeKind; text: string; onClose?: () => void }) {
  const { t } = useLanguage();
  const styles = {
    info: "bg-teal-50 text-teal-800 ring-teal-200 dark:bg-teal-500/10 dark:text-teal-200 dark:ring-teal-500/30",
    success: "bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-200 dark:ring-emerald-500/30",
    error: "bg-rose-50 text-rose-800 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-200 dark:ring-rose-500/30",
  };
  return (
    <div role="status" className={cx("flex items-start justify-between gap-4 rounded-xl p-4 text-sm ring-1", styles[kind])}>
      <span>{text}</span>
      {onClose && (
        <button type="button" className="opacity-60 hover:opacity-100" onClick={onClose} aria-label={t.ui.dismiss}>
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

/** Icon + text, used for date / time / address lines. */
export function Meta({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {children}
    </span>
  );
}

/** Rounded square with an emoji or initial, used as the leading visual of a list row. */
export function Tile({ children, tone = "teal" }: { children: React.ReactNode; tone?: Tone }) {
  return (
    <div className={cx("flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-xl font-bold", TONES[tone].tile)}>
      {children}
    </div>
  );
}

/** Consistent small buttons for list rows. */
export function RowButton({
  children,
  onClick,
  disabled,
  variant = "primary",
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "primary" | "outline" | "danger" | "ghost" | "success";
  type?: "button" | "submit";
}) {
  const styles = {
    // Homepage style: light mint with teal text, filling solid teal on hover
    // (same behaviour as the homepage's service icon tiles).
    primary:
      "bg-teal-50 text-teal-700 ring-1 ring-teal-200 hover:bg-teal-600 hover:text-white hover:ring-teal-600 " +
      "dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-500/30 dark:hover:bg-teal-500 dark:hover:text-white",
    success:
      "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-600 hover:text-white hover:ring-emerald-600 " +
      "dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30 dark:hover:bg-emerald-500 dark:hover:text-white",
    outline:
      "bg-white text-teal-700 ring-1 ring-teal-100 hover:bg-teal-50 hover:ring-teal-200 " +
      "dark:bg-slate-800 dark:text-teal-300 dark:ring-slate-700 dark:hover:bg-teal-500/10",
    danger: "bg-white text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50 dark:bg-transparent dark:text-rose-300 dark:ring-rose-500/40 dark:hover:bg-rose-500/10",
    ghost: "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cx(
        "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed",
        styles[variant]
      )}
    >
      {children}
    </button>
  );
}

export const initialsOf = (name: string) =>
  name.split(" ").filter(Boolean).map((n) => n[0]).join("").substring(0, 2).toUpperCase();
