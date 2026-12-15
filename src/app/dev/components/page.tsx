"use client";

import Link from "next/link";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ConfidenceChip } from "@/components/ConfidenceChip";
import { DataTable, type DataTableColumn } from "@/components/DataTable";
import { IllustrativeTag } from "@/components/IllustrativeTag";
import { KpiTile } from "@/components/KpiTile";
import { PriorityBadge, StatusBadge } from "@/components/PriorityBadge";
import { ReasonBars } from "@/components/ReasonBars";
import { ReviewActions } from "@/components/ReviewActions";
import { SafetyBanner } from "@/components/SafetyBanner";
import { SlaRiskIndicator } from "@/components/SlaRiskIndicator";
import { CardSkeleton, EmptyState, ErrorState, KpiSkeleton } from "@/components/StateViews";
import { StatusTimeline } from "@/components/StatusTimeline";
import { INITIAL_MOCK_COMPLAINTS } from "@/lib/mocks";
import { sortComplaints } from "@/lib/sorting";
import type { Complaint } from "@/lib/types";

export default function ComponentShowcasePage() {
  const sampleComplaints = sortComplaints(INITIAL_MOCK_COMPLAINTS.slice(0, 4));
  const demo101 = INITIAL_MOCK_COMPLAINTS[0];
  const [tableState, setTableState] = useState<"loaded" | "loading" | "empty" | "error">("loaded");
  const [lastDecision, setLastDecision] = useState<string>("None yet");

  const columns: DataTableColumn<Complaint>[] = [
    {
      key: "id",
      header: "ID",
      className: "whitespace-nowrap",
      render: (c) => (
        <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
          {c.id}
        </span>
      ),
    },
    {
      key: "text",
      header: "Complaint",
      render: (c) => (
        <div>
          <p className="font-body text-body-md text-light-on-surface font-medium">
            {c.text}
          </p>
          <span className="font-mono text-label-sm text-light-on-surface-variant">
            {c.feeder ?? c.recommended_office}
          </span>
        </div>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      className: "whitespace-nowrap",
      render: (c) => <PriorityBadge priority={c.priority} />,
    },
    {
      key: "confidence",
      header: "Conf.",
      className: "whitespace-nowrap",
      render: (c) => (
        <ConfidenceChip confidence={c.confidence} needsReview={c.needs_review} />
      ),
    },
    {
      key: "sla",
      header: "SLA",
      className: "whitespace-nowrap",
      render: (c) => (
        <SlaRiskIndicator
          predictedHours={c.predicted_hours}
          slaLimitHours={c.sla_limit_hours}
          slaRisk={c.sla_risk}
        />
      ),
    },
  ];

  return (
    <AppShell
      title="SHARED COMPONENT GALLERY"
      headerRight={
        <Link
          href="/complaints/DEMO-101"
          className="inline-flex items-center min-h-9 px-gutter-md py-1 rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:opacity-90"
        >
          Open DEMO-101 Review
        </Link>
      }
    >
      {/* 1. SafetyBanner variants */}
      <section className="flex flex-col gap-gutter-md">
        <h2 className="font-label text-label-sm uppercase text-light-on-surface-variant">
          1. SafetyBanner (Strip, Card, Inline, Consumer)
        </h2>
        <SafetyBanner
          variant="card"
          title="URGENT SAFETY HAZARD"
          idsLabel="DEMO-101 • DEMO-104"
          message="2 active electrical hazards detected. Hazards bypass confidence gating."
          actionLabel="Inspect DEMO-101"
          actionHref="/complaints/DEMO-101"
        />
        <SafetyBanner
          variant="inline"
          message="Escalate now. Do not wait for model confidence."
        />
        <SafetyBanner
          variant="consumer"
          message="If someone is in immediate danger, call 112 / your local emergency line."
        />
      </section>

      {/* 2. Badges, Chips & Tags */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col gap-gutter-lg">
        <h2 className="font-label text-label-sm uppercase text-light-on-surface-variant">
          2. PriorityBadge, StatusBadge, ConfidenceChip & IllustrativeTag
        </h2>
        <div className="flex flex-wrap items-center gap-gutter-md">
          <PriorityBadge priority="URGENT" />
          <PriorityBadge priority="HIGH" />
          <PriorityBadge priority="NORMAL" />
          <StatusBadge status="OPEN" />
          <StatusBadge status="IN_PROGRESS" />
          <StatusBadge status="RESOLVED" />
          <IllustrativeTag forceShow />
        </div>

        <div className="flex flex-wrap items-center gap-gutter-md">
          <ConfidenceChip confidence={0.62} needsReview />
          <ConfidenceChip confidence={0.91} needsReview={false} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <ConfidenceChip confidence={0.62} needsReview variant="detailed" />
          <ConfidenceChip confidence={0.91} needsReview={false} variant="detailed" />
        </div>
      </section>

      {/* 3. KpiTile & SlaRiskIndicator */}
      <section className="flex flex-col gap-gutter-md">
        <h2 className="font-label text-label-sm uppercase text-light-on-surface-variant">
          3. KpiTile (All Variants) & SlaRiskIndicator (All Risk Levels)
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          <KpiTile
            className="lg:col-span-5"
            label="OPEN GRIEVANCE QUEUE"
            value={14}
            subtext="Across 6 feeders • Sector 14 Sub-Division"
            rightMeta="16 Dec, 00:42 IST"
          />
          <KpiTile
            className="lg:col-span-3"
            label="NEEDS REVIEW"
            value={5}
            subtext="Conf < 0.75"
            variant="amber-top"
            numberFont="mono"
          />
          <KpiTile
            className="lg:col-span-2"
            label="SLA AT RISK"
            value={4}
            subtext="< 2h"
            valueTone="error"
            numberFont="mono"
          />
          <KpiTile
            className="lg:col-span-2"
            label="SAFETY ALERTS"
            value={2}
            subtext="Immediate"
            variant="red-solid"
            numberFont="mono"
          />
        </div>

        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
          <SlaRiskIndicator predictedHours={5} slaLimitHours={4} slaRisk="HIGH" variant="detailed" />
          <SlaRiskIndicator predictedHours={2.5} slaLimitHours={4} slaRisk="MEDIUM" variant="detailed" />
          <SlaRiskIndicator predictedHours={8} slaLimitHours={24} slaRisk="LOW" variant="detailed" />
        </div>
      </section>

      {/* 4. ReasonBars, StatusTimeline & ReviewActions */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
          <h2 className="font-label text-label-sm uppercase text-light-on-surface-variant">
            4. ReasonBars & StatusTimeline
          </h2>
          <ReasonBars reasons={demo101.reasons} safetyFlag />
          <StatusTimeline
            title="Progress Timeline (Consumer 6-step)"
            events={[
              { step: 1, label: "1. Filed", timestamp: "16 Dec, 00:42 IST", state: "completed" },
              { step: 2, label: "2. Recorded", timestamp: "16 Dec, 00:43 IST", state: "completed" },
              { step: 3, label: "3. Reviewed by operator", timestamp: "16 Dec, 00:48 IST", state: "completed" },
              {
                step: 4,
                label: "4. Assigned to office",
                detail: "Sector 14 Field Unit A notified",
                state: "current",
              },
              { step: 5, label: "5. Field or desk action", state: "pending" },
              { step: 6, label: "6. Resolved", state: "pending" },
            ]}
          />
        </div>

        <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
          <h2 className="font-label text-label-sm uppercase text-light-on-surface-variant">
            5. ReviewActions (Last action: {lastDecision})
          </h2>
          <ReviewActions
            complaint={demo101}
            enableShortcuts={false}
            onDecision={(d) => {
              setLastDecision(`${d.action} (${d.category ?? demo101.category})`);
            }}
          />
        </div>
      </section>

      {/* 5. DataTable States */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <h2 className="font-label text-label-sm uppercase text-light-on-surface-variant">
            6. DataTable States (Loaded / Loading Skeleton / Empty / Error)
          </h2>
          <div className="flex items-center gap-gutter-xs" role="group" aria-label="Toggle table state">
            {(["loaded", "loading", "empty", "error"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTableState(mode)}
                className={`px-3 py-1 rounded font-label text-label-sm uppercase border ${
                  tableState === mode
                    ? "bg-light-primary text-light-on-primary border-light-primary"
                    : "bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={tableState === "empty" ? [] : sampleComplaints}
          getRowKey={(c) => c.id}
          getRowClassName={(c) =>
            c.safety_flag
              ? "border-l-[3px] border-l-light-error bg-light-surface-container-lowest hover:bg-light-surface-container-low"
              : "bg-light-surface-container-lowest hover:bg-light-surface-container-low"
          }
          loading={tableState === "loading"}
          error={tableState === "error" ? "FastAPI connection timed out (simulated error state)." : null}
          onRetry={() => setTableState("loaded")}
          onEmptyAction={() => setTableState("loaded")}
          emptyActionLabel="Reset filter"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <div className="lg:col-span-3">
            <KpiSkeleton count={1} />
          </div>
          <div className="lg:col-span-4">
            <CardSkeleton lines={3} />
          </div>
          <div className="lg:col-span-5 flex flex-col gap-gutter-md">
            <EmptyState
              title="No matching alerts"
              description="All active feeders are within normal parameters."
            />
            <ErrorState message="Sample error state banner." />
          </div>
        </div>
      </section>
    </AppShell>
  );
}
