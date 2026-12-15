import type { Complaint, SlaRisk } from "./types";

const SLA_RISK_RANK: Record<SlaRisk, number> = {
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

/**
 * Deterministic queue sort:
 * 1. safety_flag desc (true first)
 * 2. sla_risk desc (HIGH -> MEDIUM -> LOW)
 * 3. submitted_at asc (oldest waiting first)
 */
export function sortComplaints(items: readonly Complaint[]): Complaint[] {
  return [...items].sort((a, b) => {
    if (a.safety_flag !== b.safety_flag) {
      return a.safety_flag ? -1 : 1;
    }
    const riskDiff = SLA_RISK_RANK[b.sla_risk] - SLA_RISK_RANK[a.sla_risk];
    if (riskDiff !== 0) {
      return riskDiff;
    }
    return Date.parse(a.submitted_at) - Date.parse(b.submitted_at);
  });
}

export const CONFIDENCE_THRESHOLD = 0.75;

export const OFFICES = [
  "Sector 14 Sub-Division",
  "Indiranagar O&M",
  "Koramangala O&M",
  "HSR Sub-Division",
  "HSR Billing Cell",
  "Malleswaram Wing",
  "Jayanagar Central",
  "Whitefield Feeder-4",
] as const;

export const CATEGORY_LABELS: Record<Complaint["category"], string> = {
  SAFETY: "Electrical safety hazard",
  SUPPLY: "No supply",
  METER: "Meter problem",
  BILLING: "Billing issue",
};

export function formatIstTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return (
    new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Kolkata",
    }).format(date) + " IST"
  );
}

export function formatWaitingDuration(iso: string, referenceIso = "2026-12-16T01:15:00+05:30"): string {
  const submitted = Date.parse(iso);
  const now = Date.parse(referenceIso);
  const mins = Math.max(1, Math.round((now - submitted) / 60000));
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}
