"use client";

import { useParams } from "next/navigation";
import { UnifiedLoginView } from "@/components/UnifiedLoginView";
import type { Role } from "@/lib/types";

export default function RoleSignInPage() {
  const params = useParams<{ role: string }>();
  const raw = String(params.role ?? "operator").toUpperCase();
  const initialRole: Role =
    raw === "CONSUMER" || raw === "TECHNICIAN" || raw === "ADMIN"
      ? raw
      : "OPERATOR";
  return <UnifiedLoginView initialRole={initialRole} />;
}
