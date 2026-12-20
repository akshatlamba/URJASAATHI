import type {
  OutageZone,
  PlannedInterruption,
  ServiceNotification,
} from "../types";

export const MOCK_INTERRUPTIONS: PlannedInterruption[] = [
  {
    id: "INT-2026-01",
    title: "Sector 9 & 10 Transformer Maintenance",
    area: "Sector 9, Sector 10",
    feeder: "11 kV Rai Feeder",
    date: "2026-12-22",
    time_window: "09:30 – 12:30 IST",
    status: "SCHEDULED",
    reason: "Preventive oil filtration and bushing inspection",
    affected_consumers: 420,
  },
  {
    id: "INT-2026-02",
    title: "Central Market Cable Upgrade",
    area: "Central Market Block B",
    feeder: "33/11 kV Koramangala",
    date: "2026-12-24",
    time_window: "07:00 – 10:00 IST",
    status: "SCHEDULED",
    reason: "Replacing aged underground XLPE jumper cables",
    affected_consumers: 680,
  },
  {
    id: "INT-2026-03",
    title: "East Industrial Feeder Testing",
    area: "East Industrial Estate",
    feeder: "11 kV HSR Feeder-04",
    date: "2026-12-26",
    time_window: "11:00 – 14:00 IST",
    status: "SCHEDULED",
    reason: "Protection relay calibration and load balancing",
    affected_consumers: 215,
  },
  {
    id: "INT-2026-04",
    title: "Substation North Insulator Wash",
    area: "Sector 14 North Pocket",
    feeder: "11 kV Malleswaram Feeder-02",
    date: "2026-12-19",
    time_window: "06:30 – 08:30 IST",
    status: "COMPLETED",
    reason: "Winter fog flashover prevention cleaning",
    affected_consumers: 310,
  },
];

export const MOCK_OUTAGES: OutageZone[] = [
  {
    id: "DEMO-101",
    area: "Sector 14 Sub-Division (Vidya Mandir Gate)",
    feeder: "11 kV Rai Feeder",
    lat: 28.9845,
    lng: 77.0189,
    radius_m: 280,
    status: "SAFETY_ALERT",
    affected_consumers: 85,
    eta_restore: "5.0 hrs",
  },
  {
    id: "DEMO-103",
    area: "Indiranagar 100ft Road",
    feeder: "11 kV Indiranagar Feeder",
    lat: 12.9784,
    lng: 77.6408,
    radius_m: 450,
    status: "OUTAGE",
    affected_consumers: 240,
    eta_restore: "3.5 hrs",
  },
  {
    id: "INT-2026-01",
    area: "Sector 9 & 10 (Planned Maintenance)",
    feeder: "11 kV Rai Feeder",
    lat: 28.9912,
    lng: 77.0264,
    radius_m: 520,
    status: "PLANNED",
    affected_consumers: 420,
    eta_restore: "22 Dec, 12:30 IST",
  },
];

export const MOCK_NOTIFICATIONS: ServiceNotification[] = [
  {
    id: "NTF-101",
    title: "Safety Crew En Route — Vidya Mandir Gate",
    message:
      "Line crew dispatched to inspect sparking pole on 11 kV Rai Feeder. Please keep distance.",
    timestamp: "12 min ago",
    severity: "URGENT",
    read: false,
  },
  {
    id: "NTF-102",
    title: "Planned Maintenance: Sector 9 & 10",
    message:
      "Scheduled supply pause on 22 Dec, 09:30–12:30 IST for transformer maintenance.",
    timestamp: "2 hrs ago",
    severity: "INFO",
    read: false,
  },
  {
    id: "NTF-103",
    title: "Feeder Restored — Sector 14 North",
    message:
      "Preventive insulator cleaning completed ahead of schedule. Supply is normal.",
    timestamp: "Yesterday",
    severity: "RESOLVED",
    read: true,
  },
];
