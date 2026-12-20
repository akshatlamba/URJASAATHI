import {
  AlertTriangle,
  BarChart3,
  Bell,
  Calendar,
  Clock,
  Cpu,
  FilePlus2,
  FolderKanban,
  Home,
  LayoutGrid,
  List,
  Map,
  MapPin,
  UserCircle,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "./types";

export interface NavItemConfig {
  id: string;
  label: string;
  href: string;
  Icon: LucideIcon;
  section: string;
  matchPrefixes?: readonly string[];
  badgeType?: "safety" | "queue";
}

export interface NavSectionGroup {
  section: string;
  items: readonly NavItemConfig[];
}

export const ROLE_NAV_CONFIG: Record<Role, readonly NavSectionGroup[]> = {
  CONSUMER: [
    {
      section: "Consumer Portal",
      items: [
        { id: "home", label: "Home", href: "/home", Icon: Home, section: "Consumer Portal" },
        { id: "file-complaint", label: "Submit complaint", href: "/file-complaint", Icon: FilePlus2, section: "Consumer Portal" },
        { id: "my-complaints", label: "Complaints", href: "/my-complaints", Icon: FolderKanban, section: "Consumer Portal", matchPrefixes: ["/my-complaints", "/track/"] },
        { id: "interruptions", label: "Interruptions", href: "/interruptions", Icon: Calendar, section: "Consumer Portal" },
        { id: "outage-map", label: "Outage map", href: "/outage-map", Icon: Map, section: "Consumer Portal" },
        { id: "notifications", label: "Alerts", href: "/notifications", Icon: Bell, section: "Consumer Portal" },
        { id: "profile", label: "Profile", href: "/profile", Icon: UserCircle, section: "Consumer Portal" },
      ],
    },
  ],
  TECHNICIAN: [
    {
      section: "Field App",
      items: [
        { id: "tech-tasks", label: "My tasks", href: "/technician", Icon: Wrench, section: "Field App", matchPrefixes: ["/technician/tasks/"] },
        { id: "tech-schedule", label: "Schedule", href: "/technician/schedule", Icon: Calendar, section: "Field App" },
        { id: "tech-map", label: "Map", href: "/technician/map", Icon: MapPin, section: "Field App" },
        { id: "tech-profile", label: "Profile", href: "/technician/profile", Icon: UserCircle, section: "Field App" },
      ],
    },
  ],
  OPERATOR: [
    {
      section: "Operations",
      items: [
        { id: "dashboard", label: "Overview", href: "/dashboard", Icon: LayoutGrid, section: "Operations" },
        { id: "queue", label: "Complaints", href: "/queue", Icon: List, section: "Operations", matchPrefixes: ["/queue", "/complaints/"], badgeType: "queue" },
        { id: "safety", label: "Safety alerts", href: "/safety", Icon: AlertTriangle, section: "Operations", badgeType: "safety" },
        { id: "outage-monitoring", label: "Outage map", href: "/outage-monitoring", Icon: Map, section: "Operations" },
        { id: "interruption-calendar", label: "Interruptions", href: "/interruption-calendar", Icon: Calendar, section: "Operations" },
        { id: "analytics", label: "Analytics", href: "/analytics", Icon: BarChart3, section: "Operations" },
      ],
    },
  ],
  ADMIN: [
    {
      section: "Operations",
      items: [
        { id: "dashboard", label: "Overview", href: "/dashboard", Icon: LayoutGrid, section: "Operations" },
        { id: "queue", label: "Complaints", href: "/queue", Icon: List, section: "Operations", matchPrefixes: ["/queue", "/complaints/"], badgeType: "queue" },
        { id: "safety", label: "Safety alerts", href: "/safety", Icon: AlertTriangle, section: "Operations", badgeType: "safety" },
        { id: "outage-monitoring", label: "Outage map", href: "/outage-monitoring", Icon: Map, section: "Operations" },
        { id: "interruption-calendar", label: "Interruptions", href: "/interruption-calendar", Icon: Calendar, section: "Operations" },
        { id: "analytics", label: "Analytics", href: "/analytics", Icon: BarChart3, section: "Operations" },
      ],
    },
    {
      section: "Governance",
      items: [
        { id: "admin-model", label: "Model performance", href: "/admin/model", Icon: Cpu, section: "Governance" },
        { id: "admin-audit", label: "Audit log", href: "/admin/audit", Icon: Clock, section: "Governance" },
        { id: "admin-users", label: "Users", href: "/admin/users", Icon: Users, section: "Governance" },
      ],
    },
  ],
};

export function isNavItemActive(pathname: string, item: NavItemConfig): boolean {
  if (pathname === item.href) return true;
  if (item.matchPrefixes) {
    return item.matchPrefixes.some((p) => pathname.startsWith(p));
  }
  return false;
}
