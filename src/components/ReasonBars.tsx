import type { Reason } from "@/lib/types";

interface ReasonBarsProps {
  reasons: readonly Reason[];
  safetyFlag?: boolean;
}

export function ReasonBars({ reasons, safetyFlag = false }: ReasonBarsProps) {
  const maxAbs = Math.max(
    0.01,
    ...reasons.map((r) => Math.abs(r.contribution))
  );

  return (
    <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col gap-gutter-md">
      <h2 className="font-headline text-headline-md uppercase text-light-on-surface">
        WHY THIS SUGGESTION
      </h2>

      {reasons.length === 0 ? (
        <p className="font-body text-body-sm text-light-on-surface-variant">
          No token-level feature contributions returned for this record.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-gutter-xs">
            <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
              Keywords:
            </span>
            {reasons.map((r, index) => {
              const isPrimaryHazardChip = safetyFlag && index === 0;
              return (
                <span
                  key={r.feature}
                  className={
                    isPrimaryHazardChip
                      ? "px-2 py-0.5 rounded bg-light-error-container text-light-on-error-container border border-light-error font-mono text-label-sm"
                      : "px-2 py-0.5 rounded bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-mono text-label-sm"
                  }
                >
                  &ldquo;{r.feature}&rdquo;
                </span>
              );
            })}
          </div>

          <div className="flex flex-col gap-gutter-sm">
            {reasons.map((r, index) => {
              const widthPct = Math.max(
                10,
                Math.min(100, Math.round((Math.abs(r.contribution) / maxAbs) * 88))
              );
              const isLeadHazard = safetyFlag && index === 0;
              const sign = r.contribution >= 0 ? "+" : "";

              return (
                <div
                  key={r.feature}
                  className="grid grid-cols-12 items-center gap-gutter-sm"
                >
                  <span className="col-span-5 font-body text-body-sm text-light-on-surface truncate">
                    &ldquo;{r.feature}&rdquo;
                  </span>
                  <div className="col-span-5 h-2 rounded-full bg-light-surface-container-low overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isLeadHazard ? "bg-light-error" : "bg-light-secondary"
                      }`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                  <span
                    className={`col-span-2 text-right font-mono text-label-sm tabular-nums ${
                      isLeadHazard
                        ? "text-light-on-error-container"
                        : "text-light-on-surface"
                    }`}
                  >
                    {sign}
                    {r.contribution.toFixed(2)}
                  </span>
                </div>
              );
            })}
          </div>
        </>
      )}

      <p className="font-body text-body-sm text-light-on-surface-variant">
        Shows influence, not proof of cause
      </p>
    </article>
  );
}
