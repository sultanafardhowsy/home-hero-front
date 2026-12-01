"use client";

import { useEffect, useState } from "react";
import { Settings2 } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useI18n } from "@/lib/i18n";
import { ApiError, apiFetch } from "@/lib/api";
import { Notice, Panel, RowButton } from "@/components/dashboard/ui";

type Key = "commissionPercent" | "freeCancelHours" | "lateCancelRefundPercent" | "autoConfirmHours";
interface SettingsData { values: Record<Key, number>; limits: Record<Key, { min: number; max: number; integer?: boolean }> }
const KEYS: Key[] = ["commissionPercent", "freeCancelHours", "lateCancelRefundPercent", "autoConfirmHours"];

/** Admin: commission and booking policy. */
export default function SettingsPanel() {
  const { t } = useLanguage();
  const i = useI18n();
  const a = t.adm;
  const [data, setData] = useState<SettingsData | null>(null);
  const [form, setForm] = useState<Record<Key, string> | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const apply = (d: SettingsData) => {
    setData(d);
    setForm(Object.fromEntries(KEYS.map((k) => [k, String(d.values[k])])) as Record<Key, string>);
  };
  useEffect(() => {
    apiFetch<SettingsData>("/api/admin/settings").then(apply).catch((e) => setNotice({ kind: "error", text: (e as ApiError).message }));
  }, []);

  const save = async () => {
    if (!form || !data) return;
    const changed = Object.fromEntries(KEYS.filter((k) => Number(form[k]) !== data.values[k]).map((k) => [k, Number(form[k])]));
    if (!Object.keys(changed).length) return;
    setSaving(true);
    try {
      apply(await apiFetch<SettingsData>("/api/admin/settings", { method: "PATCH", body: changed }));
      setNotice({ kind: "success", text: a.saved });
    } catch (e) {
      setNotice({ kind: "error", text: (e as ApiError).message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Panel icon={Settings2} title={a.settingsTitle} subtitle={a.settingsNote}>
      {notice && (
        <div className="mb-4">
          <Notice kind={notice.kind} text={notice.text} onClose={() => setNotice(null)} />
        </div>
      )}
      {!form || !data ? (
        <p className="text-sm text-slate-500">{t.common.loading}</p>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {KEYS.map((k) => (
              <label key={k} className="space-y-1">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{a.settingNames[k]}</span>
                <input
                  type="number"
                  min={data.limits[k].min}
                  max={data.limits[k].max}
                  step={data.limits[k].integer ? 1 : 0.5}
                  value={form[k]}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <span className="text-xs text-slate-500">
                  {a.range.replace("{min}", i.num(data.limits[k].min)).replace("{max}", i.num(data.limits[k].max))}
                </span>
              </label>
            ))}
          </div>
          <RowButton disabled={saving} onClick={save}>
            {saving ? t.common.processing : a.save}
          </RowButton>
        </div>
      )}
    </Panel>
  );
}
