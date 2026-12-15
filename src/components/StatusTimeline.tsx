import { Check } from "lucide-react";
import type { TimelineEvent } from "@/lib/types";

interface StatusTimelineProps {
  events: readonly TimelineEvent[];
  title?: string;
  currentBadgeLabel?: string;
}

export function StatusTimeline({
  events,
  title = "Status Timeline",
  currentBadgeLabel = "Current",
}: StatusTimelineProps) {
  return (
    <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col gap-gutter-md">
      <h2 className="font-label text-label-sm uppercase text-light-on-surface-variant">
        {title}
      </h2>
      <ol className="flex flex-col gap-gutter-sm">
        {events.map((event) => {
          if (event.state === "completed") {
            return (
              <li
                key={event.step}
                className="flex items-center justify-between gap-gutter-md"
              >
                <div className="flex items-center gap-gutter-sm">
                  <span className="w-6 h-6 rounded-full bg-light-success text-light-on-success flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" strokeWidth={2.25} aria-hidden="true" />
                  </span>
                  <div className="flex flex-col">
                    <span className="font-body text-body-md text-light-on-surface">
                      {event.label}
                    </span>
                    {event.detail ? (
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        {event.detail}
                      </span>
                    ) : null}
                  </div>
                </div>
                {event.timestamp ? (
                  <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums shrink-0">
                    {event.timestamp}
                  </span>
                ) : null}
              </li>
            );
          }

          if (event.state === "current") {
            return (
              <li
                key={event.step}
                aria-current="step"
                className="flex items-center justify-between gap-gutter-md bg-light-primary-container p-gutter-sm rounded border border-light-primary"
              >
                <div className="flex items-center gap-gutter-sm">
                  <span className="w-6 h-6 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0 font-mono text-label-sm tabular-nums">
                    {event.step}
                  </span>
                  <div className="flex flex-col">
                    <span className="font-label text-label-lg text-light-on-surface">
                      {event.label}
                    </span>
                    {event.detail ? (
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        {event.detail}
                      </span>
                    ) : null}
                  </div>
                </div>
                {event.timestamp ? (
                  <span className="font-mono text-label-sm text-light-on-surface tabular-nums whitespace-nowrap">
                    {event.timestamp}
                  </span>
                ) : (
                  <span className="px-gutter-sm py-0.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm uppercase whitespace-nowrap">
                    {currentBadgeLabel}
                  </span>
                )}
              </li>
            );
          }

          return (
            <li
              key={event.step}
              className="flex items-center justify-between gap-gutter-md"
            >
              <div className="flex items-center gap-gutter-sm">
                <span className="w-6 h-6 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant flex items-center justify-center shrink-0 font-mono text-label-sm tabular-nums">
                  {event.step}
                </span>
                <span className="font-body text-body-md text-light-on-surface-variant">
                  {event.label}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </article>
  );
}
