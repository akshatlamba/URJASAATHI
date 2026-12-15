import {
  AlertTriangle,
  BarChart3,
  Clock,
  Cpu,
  FilePlus2,
  FolderKanban,
  LayoutGrid,
  List,
  MapPin,
  Users,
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
      section: "Consumer Desk",
      items: [
        {
          id: "file-complaint",
          label: "File complaint",
          href: "/file-complaint",
          Icon: FilePlus2,
          section: "Consumer Desk",
        },
        {
          id: "track-complaint",
          label: "Track complaint",
          href: "/track/DEMO-101",
          Icon: MapPin,
          section: "Consumer Desk",
          matchPrefixes: ["/track/"],
        },
        {
          id: "my-complaints",
          label: "My complaints",
          href: "/my-complaints",
          Icon: FolderKanban,
          section: "Consumer Desk",
        },
      ],
    },
  ],
  OPERATOR: [
    {
      section: "Operations",
      items: [
        {
          id: "dashboard",
          label: "Dashboard",
          href: "/dashboard",
          Icon: LayoutGrid,
          section: "Operations",
        },
        {
          id: "queue",
          label: "Queue",
          href: "/queue",
          Icon: List,
          section: "Operations",
          matchPrefixes: ["/queue", "/complaints/"],
          badgeType: "queue",
        },
        {
          id: "safety",
          label: "Safety alerts",
          href: "/safety",
          Icon: AlertTriangle,
          section: "Operations",
          badgeType: "safety",
        },
        {
          id: "analytics",
          label: "Analytics",
          href: "/analytics",
          Icon: BarChart3,
          section: "Operations",
        },
      ],
    },
  ],
  ADMIN: [
    {
      section: "Operations",
      items: [
        {
          id: "dashboard",
          label: "Dashboard",
          href: "/dashboard",
          Icon: LayoutGrid,
          section: "Operations",
        },
        {
          id: "queue",
          label: "Queue",
          href: "/queue",
          Icon: List,
          section: "Operations",
          matchPrefixes: ["/queue", "/complaints/"],
          badgeType: "queue",
        },
        {
          id: "safety",
          label: "Safety alerts",
          href: "/safety",
          Icon: AlertTriangle,
          section: "Operations",
          badgeType: "safety",
        },
        {
          id: "analytics",
          label: "Analytics",
          href: "/analytics",
          Icon: BarChart3,
          section: "Operations",
        },
      ],
    },
    {
      section: "Governance",
      items: [
        {
          id: "admin-model",
          label: "Model performance",
          href: "/admin/model",
          Icon: Cpu,
          section: "Governance",
        },
        {
          id: "admin-audit",
          label: "Audit log",
          href: "/admin/audit",
          Icon: Clock,
          section: "Governance",
        },
        {
          id: "admin-users",
          label: "Users",
          href: "/admin/users",
          Icon: Users,
          section: "Governance",
        },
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
