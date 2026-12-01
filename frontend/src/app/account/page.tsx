"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, LogOut, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { ApiError, apiFetch, StoredUser } from "@/lib/api";
import { DashboardShell, Notice, Panel, RowButton } from "@/components/dashboard/ui";

const field =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-teal-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100";

// The signed-in user from localStorage (none while rendering on the server).
const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};
const readUser = () => localStorage.getItem("user");
const readNothing = () => "";

/** Account security: change password, sign out of every device. */
export default function AccountPage() {
  const { t } = useLanguage();
  const s = t.sec;
  const router = useRouter();
  // "" on the server, null when signed out, else the saved user JSON.
  const raw = useSyncExternalStore(subscribe, readUser, readNothing);
  const user: StoredUser | null = raw ? (JSON.parse(raw) as StoredUser) : null;
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (raw === null) router.push("/login");
  }, [raw, router]);

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next.length < 8) return setNotice({ kind: "error", text: s.tooShort });
    if (next !== confirm) return setNotice({ kind: "error", text: s.mismatch });
    setBusy(true);
    setNotice(null);
    try {
      const res = await apiFetch<StoredUser>("/api/auth/password", { method: "PATCH", body: { currentPassword: current, newPassword: next } });
      // The old token no longer works; keep this device signed in with the new one.
      localStorage.setItem("user", JSON.stringify({ ...user, ...res }));
      setCurrent("");
      setNext("");
      setConfirm("");
      setNotice({ kind: "success", text: s.changed });
    } catch (err) {
      setNotice({ kind: "error", text: (err as ApiError).message });
    } finally {
      setBusy(false);
    }
  };

  const signOutEverywhere = async () => {
    if (!window.confirm(s.everywhereConfirm)) return;
    setBusy(true);
    try {
      await apiFetch("/api/auth/logout-all", { method: "POST" });
    } catch {
      // Signed out locally either way.
    }
    localStorage.removeItem("user");
    router.push("/login");
  };

  if (!user) return null;

  return (
    <DashboardShell>
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{s.title}</h1>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            {user.name} · {user.email}
          </p>
        </div>
        {notice && <Notice kind={notice.kind} text={notice.text} onClose={() => setNotice(null)} />}

        <Panel icon={KeyRound} title={s.changeTitle} subtitle={s.changeNote}>
          <form onSubmit={changePassword} className="space-y-3">
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{s.current}</span>
              <input type="password" autoComplete="current-password" required className={field} value={current} onChange={(e) => setCurrent(e.target.value)} />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{s.newPassword}</span>
              <input type="password" autoComplete="new-password" required minLength={8} maxLength={72} className={field} value={next} onChange={(e) => setNext(e.target.value)} />
              <span className="text-xs text-slate-500">{s.rule}</span>
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{s.confirm}</span>
              <input type="password" autoComplete="new-password" required className={field} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </label>
            <RowButton type="submit" disabled={busy}>
              {busy ? t.common.processing : s.save}
            </RowButton>
          </form>
        </Panel>

        <Panel icon={ShieldCheck} tone="rose" title={s.everywhereTitle} subtitle={s.everywhereNote}>
          <RowButton variant="danger" disabled={busy} onClick={signOutEverywhere}>
            <LogOut className="h-4 w-4" /> {s.everywhere}
          </RowButton>
        </Panel>
      </div>
    </DashboardShell>
  );
}
