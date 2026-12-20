import type {
  AuditLogEntry,
  Category,
  Complaint,
  DashboardStats,
  ModelMetrics,
  Priority,
  Status,
} from "./types";
import { CATEGORY_LABELS, CONFIDENCE_THRESHOLD } from "./sorting";

const DEMO_MAP_IMAGE = "/evidence/hanging-wire.svg";

const DEMO_POLE_IMAGE = "/evidence/school-pole-spark.png";

export const INITIAL_MOCK_COMPLAINTS: Complaint[] = [
  {
    id: "DEMO-101",
    text: "Pole near school gate sparking since morning, kids pass here",
    consumer_account: "4821 7730 15",
    submitted_at: "2026-12-16T00:42:00+05:30",
    status: "OPEN",
    category: "SAFETY",
    recommended_office: "Sector 14 Sub-Division",
    predicted_hours: 5.0,
    sla_limit_hours: 4.0,
    sla_risk: "HIGH",
    priority: "URGENT",
    confidence: 0.62,
    needs_review: true,
    safety_flag: true,
    reasons: [
      { feature: "sparking", contribution: 0.41 },
      { feature: "pole", contribution: 0.24 },
      { feature: "school", contribution: 0.18 },
    ],
    location: {
      lat: 28.9845,
      lng: 77.0189,
      label: "Sector 14 Sub-Division (Vidya Mandir Gate)",
    },
    consumer_name: "Priya Nair",
    feeder: "11 kV Rai Feeder",
    safety_rule: "SOP-01: spark + pole + public place (school gate)",
    photo_url: DEMO_POLE_IMAGE,
    nearest_unit: "Sector 14 Line Unit A",
    distance_km: 0.8,
    eta_mins: 6,
  },
  {
    id: "DEMO-102",
    text: "Bill jumped from Rs 1,420 to Rs 6,890 without meter reading",
    consumer_account: "4821 5520 41",
    submitted_at: "2026-12-15T19:30:00+05:30",
    status: "OPEN",
    category: "BILLING",
    recommended_office: "HSR Billing Cell",
    predicted_hours: 18.0,
    sla_limit_hours: 24.0,
    sla_risk: "LOW",
    priority: "NORMAL",
    confidence: 0.68,
    needs_review: true,
    safety_flag: false,
    reasons: [
      { feature: "bill jumped", contribution: 0.36 },
      { feature: "without reading", contribution: 0.29 },
      { feature: "Rs 6,890", contribution: 0.15 },
    ],
    location: {
      lat: 12.9121,
      lng: 77.6446,
      label: "HSR Layout Sector 2, Billing Zone B",
    },
    consumer_name: "Raghavendra Rao",
    feeder: "HSR Billing Cell",
    nearest_unit: "HSR Revenue Audit Desk",
    distance_km: 2.1,
    eta_mins: 24,
  },
  {
    id: "DEMO-103",
    text: "No power in Block C since 21:15, transformer tripped twice",
    consumer_account: "4821 4412 09",
    submitted_at: "2026-12-15T23:55:00+05:30",
    status: "OPEN",
    category: "SUPPLY",
    recommended_office: "Koramangala O&M",
    predicted_hours: 2.5,
    sla_limit_hours: 4.0,
    sla_risk: "MEDIUM",
    priority: "HIGH",
    confidence: 0.88,
    needs_review: false,
    safety_flag: false,
    reasons: [
      { feature: "transformer tripped", contribution: 0.44 },
      { feature: "no power", contribution: 0.31 },
      { feature: "Block C", contribution: 0.12 },
    ],
    location: {
      lat: 12.9352,
      lng: 77.6245,
      label: "Koramangala 4th Block, DTC-18",
    },
    consumer_name: "Ananya Deshpande",
    feeder: "33/11 kV Koramangala",
    nearest_unit: "Koramangala Maintenance Crew 2",
    distance_km: 1.9,
    eta_mins: 14,
  },
  {
    id: "DEMO-104",
    text: "Overhead service wire hanging low over bus shelter near 4th Cross",
    consumer_account: "4821 8901 22",
    submitted_at: "2026-12-16T00:50:00+05:30",
    status: "OPEN",
    category: "SAFETY",
    recommended_office: "Indiranagar O&M",
    predicted_hours: 1.5,
    sla_limit_hours: 2.0,
    sla_risk: "HIGH",
    priority: "URGENT",
    confidence: 0.91,
    needs_review: false,
    safety_flag: true,
    reasons: [
      { feature: "hanging wire", contribution: 0.49 },
      { feature: "overhead", contribution: 0.27 },
      { feature: "bus shelter", contribution: 0.21 },
    ],
    location: {
      lat: 12.9784,
      lng: 77.6408,
      label: "4th Cross Bus Stop, 11 kV Indiranagar Feeder",
    },
    consumer_name: "Karthik Subramanian",
    feeder: "11 kV Indiranagar Feeder",
    safety_rule: "SOP-02: hanging wire + live conductor + transit",
    photo_url: DEMO_MAP_IMAGE,
    nearest_unit: "Indiranagar Line Safety Unit",
    distance_km: 1.4,
    eta_mins: 9,
  },
  {
    id: "DEMO-105",
    text: "Meter terminal box warm after evening voltage surge",
    consumer_account: "4821 3108 77",
    submitted_at: "2026-12-15T22:10:00+05:30",
    status: "OPEN",
    category: "METER",
    recommended_office: "HSR Sub-Division",
    predicted_hours: 3.5,
    sla_limit_hours: 6.0,
    sla_risk: "MEDIUM",
    priority: "HIGH",
    confidence: 0.62,
    needs_review: true,
    safety_flag: false,
    reasons: [
      { feature: "terminal box", contribution: 0.32 },
      { feature: "warm", contribution: 0.26 },
      { feature: "voltage surge", contribution: 0.22 },
    ],
    location: {
      lat: 12.9154,
      lng: 77.6381,
      label: "11 kV HSR Feeder-04, 19th Main",
    },
    consumer_name: "Meera Krishnan",
    feeder: "11 kV HSR Feeder-04",
    nearest_unit: "HSR Meter Testing Squad",
    distance_km: 1.7,
    eta_mins: 15,
  },
  {
    id: "DEMO-106",
    text: "Smart meter LCD blank since afternoon, prepaid balance unclear",
    consumer_account: "4821 1904 63",
    submitted_at: "2026-12-15T17:45:00+05:30",
    status: "IN_PROGRESS",
    category: "METER",
    recommended_office: "Malleswaram Wing",
    predicted_hours: 14.0,
    sla_limit_hours: 36.0,
    sla_risk: "LOW",
    priority: "NORMAL",
    confidence: 0.89,
    needs_review: false,
    safety_flag: false,
    reasons: [
      { feature: "smart meter", contribution: 0.42 },
      { feature: "LCD blank", contribution: 0.34 },
      { feature: "prepaid", contribution: 0.11 },
    ],
    location: {
      lat: 13.0031,
      lng: 77.5643,
      label: "Malleswaram 8th Cross, Feeder-02",
    },
    consumer_name: "Suresh Hegde",
    feeder: "11 kV Malleswaram Feeder-02",
  },
  {
    id: "DEMO-107",
    text: "Three-phase supply missing in Sector 14 Market lane, shops on DG",
    consumer_account: "4821 6203 88",
    submitted_at: "2026-12-15T21:20:00+05:30",
    status: "OPEN",
    category: "SUPPLY",
    recommended_office: "Sector 14 Sub-Division",
    predicted_hours: 4.5,
    sla_limit_hours: 4.0,
    sla_risk: "HIGH",
    priority: "HIGH",
    confidence: 0.84,
    needs_review: false,
    safety_flag: false,
    reasons: [
      { feature: "three-phase missing", contribution: 0.45 },
      { feature: "market lane", contribution: 0.21 },
      { feature: "DG", contribution: 0.14 },
    ],
    location: {
      lat: 28.9891,
      lng: 77.0221,
      label: "Sector 14 Main Market, 11 kV Rai Feeder",
    },
    consumer_name: "Harpreet Singh",
    feeder: "11 kV Rai Feeder",
  },
  {
    id: "DEMO-108",
    text: "Duplicate security deposit charged on November tariff invoice",
    consumer_account: "4821 7190 54",
    submitted_at: "2026-12-15T14:15:00+05:30",
    status: "IN_PROGRESS",
    category: "BILLING",
    recommended_office: "HSR Billing Cell",
    predicted_hours: 12.0,
    sla_limit_hours: 48.0,
    sla_risk: "LOW",
    priority: "NORMAL",
    confidence: 0.92,
    needs_review: false,
    safety_flag: false,
    reasons: [
      { feature: "security deposit", contribution: 0.43 },
      { feature: "invoice", contribution: 0.28 },
      { feature: "duplicate", contribution: 0.19 },
    ],
    location: {
      lat: 12.9082,
      lng: 77.6512,
      label: "HSR Sector 1, Revenue Zone A",
    },
    consumer_name: "Deepak Malhotra",
    feeder: "HSR Billing Cell",
  },
  {
    id: "DEMO-109",
    text: "Feeder pillar door latch broken and ajar near children's park",
    consumer_account: "4821 9045 11",
    submitted_at: "2026-12-15T20:05:00+05:30",
    status: "IN_PROGRESS",
    category: "SAFETY",
    recommended_office: "Jayanagar Central",
    predicted_hours: 3.0,
    sla_limit_hours: 4.0,
    sla_risk: "MEDIUM",
    priority: "HIGH",
    confidence: 0.71,
    needs_review: true,
    safety_flag: false,
    reasons: [
      { feature: "feeder pillar", contribution: 0.38 },
      { feature: "broken", contribution: 0.25 },
      { feature: "park", contribution: 0.17 },
    ],
    location: {
      lat: 12.9298,
      lng: 77.5838,
      label: "Jayanagar 3rd Block Park Corner",
    },
    consumer_name: "Lakshmi Narayanan",
    feeder: "11 kV Jayanagar Feeder-07",
  },
  {
    id: "DEMO-110",
    text: "Frequent low voltage 165V damaging borewell pump on Rai Feeder",
    consumer_account: "4821 3341 90",
    submitted_at: "2026-12-15T18:50:00+05:30",
    status: "IN_PROGRESS",
    category: "SUPPLY",
    recommended_office: "Sector 14 Sub-Division",
    predicted_hours: 5.5,
    sla_limit_hours: 6.0,
    sla_risk: "HIGH",
    priority: "HIGH",
    confidence: 0.79,
    needs_review: false,
    safety_flag: false,
    reasons: [
      { feature: "low voltage 165V", contribution: 0.44 },
      { feature: "Rai Feeder", contribution: 0.22 },
      { feature: "pump", contribution: 0.12 },
    ],
    location: {
      lat: 28.9802,
      lng: 77.0154,
      label: "11 kV Rai Feeder, Extension Pocket B",
    },
    consumer_name: "Ramesh Chaudhary",
    feeder: "11 kV Rai Feeder",
  },
  {
    id: "DEMO-111",
    text: "Solar net-metering export units missing from December bill",
    consumer_account: "4821 6612 37",
    submitted_at: "2026-12-15T11:30:00+05:30",
    status: "RESOLVED",
    category: "BILLING",
    recommended_office: "HSR Billing Cell",
    predicted_hours: 16.0,
    sla_limit_hours: 48.0,
    sla_risk: "LOW",
    priority: "NORMAL",
    confidence: 0.73,
    needs_review: true,
    safety_flag: false,
    reasons: [
      { feature: "net-metering", contribution: 0.41 },
      { feature: "export units", contribution: 0.27 },
      { feature: "bill", contribution: 0.16 },
    ],
    location: {
      lat: 12.9188,
      lng: 77.6481,
      label: "HSR Sector 3, Rooftop Solar Cluster",
    },
    consumer_name: "Vikram Joshi",
    feeder: "HSR Billing Cell",
  },
  {
    id: "DEMO-112",
    text: "CT meter seal damaged after line crew maintenance yesterday",
    consumer_account: "4821 2089 44",
    submitted_at: "2026-12-15T10:15:00+05:30",
    status: "RESOLVED",
    category: "METER",
    recommended_office: "Malleswaram Wing",
    predicted_hours: 8.0,
    sla_limit_hours: 24.0,
    sla_risk: "LOW",
    priority: "NORMAL",
    confidence: 0.86,
    needs_review: false,
    safety_flag: false,
    reasons: [
      { feature: "CT meter", contribution: 0.39 },
      { feature: "seal damaged", contribution: 0.33 },
      { feature: "maintenance", contribution: 0.14 },
    ],
    location: {
      lat: 13.0055,
      lng: 77.5691,
      label: "Malleswaram 15th Cross Commercial Block",
    },
    consumer_name: "Neha Kulkarni",
    feeder: "11 kV Malleswaram Feeder-02",
  },
  {
    id: "DEMO-113",
    text: "Underground cable joint fault near Whitefield ITPL Main Road",
    consumer_account: "4821 5102 68",
    submitted_at: "2026-12-15T09:05:00+05:30",
    status: "RESOLVED",
    category: "SUPPLY",
    recommended_office: "Whitefield Feeder-4",
    predicted_hours: 7.5,
    sla_limit_hours: 6.0,
    sla_risk: "HIGH",
    priority: "HIGH",
    confidence: 0.93,
    needs_review: false,
    safety_flag: false,
    reasons: [
      { feature: "underground cable", contribution: 0.47 },
      { feature: "joint fault", contribution: 0.31 },
      { feature: "ITPL", contribution: 0.13 },
    ],
    location: {
      lat: 12.9855,
      lng: 77.7365,
      label: "Whitefield Feeder-4, ITPL Main Road",
    },
    consumer_name: "Arjun Menon",
    feeder: "Whitefield Feeder-4",
  },
  {
    id: "DEMO-114",
    text: "Incorrect domestic-to-commercial tariff reclassification on bill",
    consumer_account: "4821 8450 19",
    submitted_at: "2026-12-15T08:40:00+05:30",
    status: "RESOLVED",
    category: "BILLING",
    recommended_office: "Jayanagar Central",
    predicted_hours: 10.0,
    sla_limit_hours: 24.0,
    sla_risk: "LOW",
    priority: "NORMAL",
    confidence: 0.81,
    needs_review: false,
    safety_flag: false,
    reasons: [
      { feature: "tariff", contribution: 0.42 },
      { feature: "reclassification", contribution: 0.29 },
      { feature: "bill", contribution: 0.15 },
    ],
    location: {
      lat: 12.9250,
      lng: 77.5938,
      label: "Jayanagar 4th T Block",
    },
    consumer_name: "Shalini Verma",
    feeder: "11 kV Jayanagar Feeder-07",
  },
];

export const INITIAL_AUDIT_LOG: AuditLogEntry[] = [
  {
    id: "AUD-901",
    complaint_id: "DEMO-113",
    timestamp: "15 Dec, 16:20 IST",
    ai_prediction: "No supply (0.93)",
    model_version: "v2.4",
    reviewer: "Priya Nair",
    final_decision: "Accepted",
    changed: false,
    before: "Category: SUPPLY • Priority: HIGH • Office: Whitefield Feeder-4",
    after: "Unchanged — Accepted as recommended",
  },
  {
    id: "AUD-902",
    complaint_id: "DEMO-111",
    timestamp: "15 Dec, 15:10 IST",
    ai_prediction: "Billing issue (0.73)",
    model_version: "v2.4",
    reviewer: "Rajesh Kulkarni",
    final_decision: "Corrected",
    changed: true,
    before: "Category: METER • Office: Malleswaram Wing",
    after: "Category: BILLING • Office: HSR Billing Cell",
  },
  {
    id: "AUD-903",
    complaint_id: "DEMO-112",
    timestamp: "15 Dec, 13:45 IST",
    ai_prediction: "Meter problem (0.86)",
    model_version: "v2.4",
    reviewer: "Priya Nair",
    final_decision: "Accepted",
    changed: false,
    before: "Category: METER • Priority: NORMAL • Office: Malleswaram Wing",
    after: "Unchanged — Accepted as recommended",
  },
  {
    id: "AUD-904",
    complaint_id: "DEMO-114",
    timestamp: "15 Dec, 12:15 IST",
    ai_prediction: "Billing issue (0.81)",
    model_version: "v2.4",
    reviewer: "Rajesh Kulkarni",
    final_decision: "Accepted",
    changed: false,
    before: "Category: BILLING • Priority: NORMAL • Office: Jayanagar Central",
    after: "Unchanged — Accepted as recommended",
  },
];

export const INITIAL_MODEL_METRICS: ModelMetrics = {
  model_version: "v2.4",
  dataset_version: "ds-2026-12-demo",
  last_trained: "10 Dec 2026",
  confidence_threshold: CONFIDENCE_THRESHOLD,
  macro_f1: 0.68,
  safety_recall: 0.97,
  time_mae_hours: 1.14,
  override_rate_pct: 12.4,
  missed_urgent_count: 0,
  model_comparison: [
    { name: "Baseline (Keyword Rules)", macro_f1: 0.54 },
    { name: "Model A (TF-IDF + Logistic)", macro_f1: 0.63 },
    { name: "Model B (CatBoost v2.4 Active)", macro_f1: 0.68, active: true },
  ],
  predicted_vs_actual: [
    { period: "Week 1", predicted_hours: 4.1, actual_hours: 4.5 },
    { period: "Week 2", predicted_hours: 5.2, actual_hours: 4.8 },
    { period: "Week 3", predicted_hours: 6.4, actual_hours: 7.0 },
    { period: "Week 4", predicted_hours: 5.5, actual_hours: 5.0 },
    { period: "Week 5", predicted_hours: 7.3, actual_hours: 7.8 },
    { period: "Week 6", predicted_hours: 6.8, actual_hours: 6.3 },
  ],
  confusion_matrix: {
    labels: ["SUPPLY", "BILLING", "METER", "SAFETY"],
    matrix: [
      [36, 2, 4, 0],
      [1, 24, 3, 0],
      [3, 2, 14, 1],
      [0, 0, 1, 9],
    ],
  },
  calibration_curve: [
    { mean_predicted: 0.15, fraction_positive: 0.18 },
    { mean_predicted: 0.35, fraction_positive: 0.33 },
    { mean_predicted: 0.55, fraction_positive: 0.52 },
    { mean_predicted: 0.75, fraction_positive: 0.74 },
    { mean_predicted: 0.92, fraction_positive: 0.91 },
  ],
};

/**
 * Derive all KPI counts and chart aggregates directly from the live complaints list
 * so dashboard, queue, safety, and analytics always reflect store mutations.
 */
export function deriveDashboardStats(complaints: readonly Complaint[]): DashboardStats {
  const by_category: Record<Category, number> = {
    SUPPLY: 0,
    BILLING: 0,
    METER: 0,
    SAFETY: 0,
  };
  const by_status: Record<Status, number> = {
    OPEN: 0,
    IN_PROGRESS: 0,
    RESOLVED: 0,
  };
  const by_priority: Record<Priority, number> = {
    URGENT: 0,
    HIGH: 0,
    NORMAL: 0,
  };

  let needs_review_count = 0;
  let sla_at_risk_count = 0;
  let safety_alerts_count = 0;
  let sla_breached_count = 0;

  const officeBuckets = new Map<
    string,
    { sumHours: number; sumLimit: number; count: number; breachCount: number }
  >();

  for (const c of complaints) {
    by_category[c.category] += 1;
    by_status[c.status] += 1;
    by_priority[c.priority] += 1;

    if (c.status !== "RESOLVED") {
      if (c.needs_review) needs_review_count += 1;
      if (c.sla_risk === "HIGH" || c.predicted_hours > c.sla_limit_hours) {
        sla_at_risk_count += 1;
      }
      if (c.safety_flag) safety_alerts_count += 1;
    }

    if (c.predicted_hours > c.sla_limit_hours || c.sla_risk === "HIGH") {
      sla_breached_count += 1;
    }

    const bucket = officeBuckets.get(c.recommended_office) ?? {
      sumHours: 0,
      sumLimit: 0,
      count: 0,
      breachCount: 0,
    };
    bucket.sumHours += c.predicted_hours;
    bucket.sumLimit += c.sla_limit_hours;
    bucket.count += 1;
    if (c.predicted_hours > c.sla_limit_hours) bucket.breachCount += 1;
    officeBuckets.set(c.recommended_office, bucket);
  }

  const total_count = complaints.length || 1;
  const sla_breach_pct = Number(((sla_breached_count / total_count) * 100).toFixed(1));
  const sla_compliance_pct = Number((100 - sla_breach_pct).toFixed(1));

  const office_metrics = Array.from(officeBuckets.entries())
    .map(([office, b]) => {
      const avg_hours = Number((b.sumHours / b.count).toFixed(1));
      const sla_limit_hours = Number((b.sumLimit / b.count).toFixed(1));
      return {
        office,
        avg_hours,
        sla_limit_hours,
        breach: avg_hours > 4.5 || b.breachCount > 0,
        count: b.count,
      };
    })
    .sort((a, b) => a.avg_hours - b.avg_hours);

  // Derive daily distribution bucketed across Mon-Sun from complaint timestamps + seeded baseline shape
  const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const dayCounts = [2, 3, 2, 4, 3, 0, 0];
  for (const c of complaints) {
    const d = new Date(c.submitted_at);
    if (!Number.isNaN(d.getTime())) {
      const jsDay = d.getDay(); // 0=Sun..6=Sat
      const idx = jsDay === 0 ? 6 : jsDay - 1;
      dayCounts[idx] += 1;
    }
  }
  const daily_volume = dayNames.map((day, i) => ({ day, count: dayCounts[i] }));

  // Derive slowest complaint profiles from live items
  const slow_categories = [...complaints]
    .sort((a, b) => b.predicted_hours - a.predicted_hours)
    .slice(0, 5)
    .map((c) => ({
      label: `${CATEGORY_LABELS[c.category]} (${c.feeder ?? c.recommended_office})`,
      avg_hours: c.predicted_hours,
      breach: c.predicted_hours > c.sla_limit_hours,
    }));

  return {
    total_count: complaints.length,
    open_count: by_status.OPEN + by_status.IN_PROGRESS,
    in_progress_count: by_status.IN_PROGRESS,
    resolved_count: by_status.RESOLVED,
    needs_review_count,
    sla_at_risk_count,
    safety_alerts_count,
    sla_compliance_pct,
    sla_breach_pct,
    by_category,
    by_status,
    by_priority,
    office_metrics,
    daily_volume,
    slow_categories,
  };
}
