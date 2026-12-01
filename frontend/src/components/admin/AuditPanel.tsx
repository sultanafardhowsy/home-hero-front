"use client";

import { useEffect, useState } from "react";
import { ScrollText } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useI18n } from "@/lib/i18n";
import { ApiError, apiFetch } from "@/lib/api";
import { EmptyState, Notice, Panel, RowButton } from "@/components/dashboard/ui";

interface Entry {
  _id: string;
  actorName?: string;
  action: string;
  targetType?: string;
  summary?: string;
  details?: Record<string, unknown> | null;
  createdAt: string;
}
interface Page { entries: Entry[]; page: number; totalPages: number; total: number }

const GROUPS = ["provider.", "dispute.", "booking.", "user.", "plan.", "settings.", "category.", "listing.", "review.", "payout."];

/** Admin: the read-only record of admin actions. */
export default function AuditPanel() {
  const { t } = useLanguage();
  const i = useI18n();
  const a = t.adm;
  const [action, setAction] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ key: string; value: Page } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const key = `${action}|${page}`;

  useEffect(() => {
    apiFetch<Page>(`/api/admin/audit?page=${page}${action ? `&action=${encodeURIComponent(action)}` : ""}`)
      .then((value) => setData({ key, value }))
      .catch((e) => setError((e as ApiError).message));
  }, [key, action, page]);

  const value = data?.key === key ? data.value : null;

  return (
    <Panel
      icon={ScrollText}
      title={a.auditTitle}
      subtitle={a.auditNote}
      action={
        <select
          aria-label={a.allActions}
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="">{a.allActions}</option>
          {GROUPS.map((g) => (
            <option key={g} value={g}>
              {g.replace(".", "")}
            </option>
          ))}
        </select>
      }
      bodyClassName="p-0"
    >
      {error && (
        <div className="p-4">
          <Notice kind="error" text={error} onClose={() => setError(null)} />
        </div>
      )}
      {!value ? (
        <p className="p-5 text-sm text-slate-500">{t.common.loading}</p>
      ) : value.entries.length === 0 ? (
        <EmptyState icon={ScrollText} title={a.noEntries} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800/50">
                <th className="px-4 py-2">{a.when}</th>
                <th className="px-4 py-2">{a.who}</th>
                <th className="px-4 py-2">{a.what}</th>
                <th className="px-4 py-2">{a.details}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {value.entries.map((e) => (
                <tr key={e._id} className="align-top">
                  <td className="whitespace-nowrap px-4 py-2 text-xs text-slate-500">
                    {i.date(e.createdAt)} {i.num(new Date(e.createdAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }))}
                  </td>
                  <td className="px-4 py-2">{e.actorName || "—"}</td>
                  <td className="px-4 py-2 font-mono text-xs text-teal-700 dark:text-teal-300">{e.action}</td>
                  <td className="px-4 py-2 text-slate-700 dark:text-slate-200">
                    {e.summary}
                    {e.details && (
                      <details className="mt-1">
                        <summary className="cursor-pointer text-xs text-slate-500">{a.details}</summary>
                        <pre className="mt-1 max-w-md overflow-x-auto whitespace-pre-wrap rounded bg-slate-50 p-2 text-xs dark:bg-slate-800">
                          {JSON.stringify(e.details, null, 2)}
                        </pre>
                      </details>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {value.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 p-4">
              <RowButton variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                {t.pub.prev}
              </RowButton>
              <span className="text-sm text-slate-600">
                {t.pub.pageOf.replace("{page}", i.num(page)).replace("{total}", i.num(value.totalPages))}
              </span>
              <RowButton variant="outline" disabled={page >= value.totalPages} onClick={() => setPage(page + 1)}>
                {t.pub.next}
              </RowButton>
            </div>
          )}
        </div>
      )}
    </Panel>
  );
}
