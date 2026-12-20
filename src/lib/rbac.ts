import type { Role } from "./types";

export const ROLE_LANDING_PAGE: Record<Role, string> = {
  CONSUMER: "/home",
  OPERATOR: "/dashboard",
  ADMIN: "/admin/model",
  TECHNICIAN: "/technician",
};

interface RouteAccessRule {
  prefix: string;
  exact?: boolean;
  allowedRoles: readonly Role[];
}

export const ROUTE_ACCESS_RULES: readonly RouteAccessRule[] = [
  // Consumer routes
  { prefix: "/home", allowedRoles: ["CONSUMER"] },
  { prefix: "/file-complaint", allowedRoles: ["CONSUMER"] },
  { prefix: "/track/", allowedRoles: ["CONSUMER"] },
  { prefix: "/my-complaints", allowedRoles: ["CONSUMER"] },
  { prefix: "/interruptions", allowedRoles: ["CONSUMER"] },
  { prefix: "/outage-map", allowedRoles: ["CONSUMER"] },
  { prefix: "/notifications", allowedRoles: ["CONSUMER"] },
  { prefix: "/profile", allowedRoles: ["CONSUMER"] },

  // Technician routes
  { prefix: "/technician", allowedRoles: ["TECHNICIAN", "ADMIN"] },

  // Operator + Admin routes
  { prefix: "/dashboard", allowedRoles: ["OPERATOR", "ADMIN"] },
  { prefix: "/queue", allowedRoles: ["OPERATOR", "ADMIN"] },
  { prefix: "/complaints/", allowedRoles: ["OPERATOR", "ADMIN"] },
  { prefix: "/safety", allowedRoles: ["OPERATOR", "ADMIN"] },
  { prefix: "/outage-monitoring", allowedRoles: ["OPERATOR", "ADMIN"] },
  { prefix: "/interruption-calendar", allowedRoles: ["OPERATOR", "ADMIN"] },
  { prefix: "/analytics", allowedRoles: ["OPERATOR", "ADMIN"] },

  // Admin-only routes
  { prefix: "/admin/model", allowedRoles: ["ADMIN"] },
  { prefix: "/admin/audit", allowedRoles: ["ADMIN"] },
  { prefix: "/admin/users", allowedRoles: ["ADMIN"] },

  // Dev component showcase
  { prefix: "/dev/components", allowedRoles: ["OPERATOR", "ADMIN"] },
];

export function getLandingPage(role: Role): string {
  return ROLE_LANDING_PAGE[role];
}

export function isRouteAllowed(pathname: string, role: Role): boolean {
  const cleanPath = pathname.split("?")[0] || "/";
  for (const rule of ROUTE_ACCESS_RULES) {
    if (rule.exact) {
      if (cleanPath === rule.prefix) return rule.allowedRoles.includes(role);
    } else if (
      cleanPath === rule.prefix.replace(/\/$/, "") ||
      cleanPath.startsWith(rule.prefix)
    ) {
      return rule.allowedRoles.includes(role);
    }
  }
  return false;
}

export function isPublicAuthRoute(pathname: string): boolean {
  return (
    pathname === "/login" ||
    pathname.startsWith("/login/") ||
    pathname === "/account-recovery" ||
    pathname === "/unauthorized" ||
    pathname.startsWith("/api/auth/")
  );
}
