"use client";

import { useEffect, useState } from "react";
import { ClipboardCheck } from "lucide-react";
import { getOfficerFeedback, type OfficerFeedbackItem } from "@/lib/api";

export function OfficerFeedbackPanel() {
  const [items, setItems] = useState<OfficerFeedbackItem[]>([]);
  const [notice, setNotice] = useState<string>("");

  useEffect(() => {
    getOfficerFeedback()
      .then((res) => {
        setItems(res.items);
        setNotice(res.notice);
      })
      .catch(() => {});
  }, []);

  return (
    <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="w-4 h-4 text-primary" aria-hidden="true" />
          <h2 className="font-label text-label-sm uppercase text-light-on-surface-variant">
            Officer Feedback Log ({items.length})
          </h2>
        </div>
        <span className="px-2 py-0.5 rounded bg-surface-container font-mono text-[10px] text-on-surface-variant">
          No Auto-Retraining
        </span>
      </div>

      {notice ? (
        <p className="text-[12px] text-light-on-surface-variant">{notice}</p>
      ) : null}

      {items.length === 0 ? (
        <p className="text-body-sm text-light-on-surface-variant border border-dashed border-light-outline-variant rounded p-3">
          No officer overrides recorded yet. Review decisions submitted on complaints appear here with original AI snapshots preserved separately.
        </p>
      ) : (
        <div className="overflow-x-auto border border-light-outline-variant rounded">
          <table className="w-full text-left text-body-sm">
            <thead className="bg-surface-container font-mono text-[10px] uppercase text-on-surface-variant">
              <tr>
                <th className="px-3 py-2">Complaint</th>
                <th className="px-3 py-2">Original AI</th>
                <th className="px-3 py-2">Decision</th>
                <th className="px-3 py-2">Correction</th>
                <th className="px-3 py-2">Reviewer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {items.slice(0, 10).map((f) => (
                <tr key={f.id}>
                  <td className="px-3 py-2 font-mono text-[11px] text-on-surface">{f.complaint_id}</td>
                  <td className="px-3 py-2 font-mono text-[11px] text-on-surface-variant">
                    {f.original_category} ({f.original_confidence.toFixed(2)}) • {f.original_priority}
                  </td>
                  <td className="px-3 py-2 font-mono text-[11px] text-on-surface">{f.decision}</td>
                  <td className="px-3 py-2 text-[11px] text-on-surface-variant">
                    {[f.corrected_category, f.corrected_office, f.corrected_priority].filter(Boolean).join(" / ") || "Unchanged"}
                    {f.override_reason ? ` — ${f.override_reason}` : ""}
                  </td>
                  <td className="px-3 py-2 font-mono text-[10px] text-on-surface-variant">
                    {f.reviewer_name} ({f.reviewer_role})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </article>
  );
}
