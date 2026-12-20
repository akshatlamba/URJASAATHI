"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ShieldCheck, UserCheck, Users } from "lucide-react";
import { AdminGovernanceShell } from "@/components/AdminGovernanceShell";
import { ErrorState, TableSkeleton } from "@/components/StateViews";
import { listUsers } from "@/lib/api";
import { useSession } from "@/lib/session-store";
import type { Role, User } from "@/lib/types";

const ROLE_SCOPE: Record<Role, string> = {
  CONSUMER: "/home, /file-complaint, /track/[id], /my-complaints, /interruptions, /outage-map, /profile",
  TECHNICIAN: "/technician, /technician/tasks/[id], /technician/schedule, /technician/map, /technician/profile",
  OPERATOR: "/dashboard, /queue, /complaints/[id], /safety, /outage-monitoring, /interruption-calendar, /analytics",
  ADMIN: "All Operator & Technician routes + /admin/model, /admin/audit, /admin/users",
};

export default function AdminUsersPage() {
  const currentUser = useSession((s) => s.user);
  const [roleFilter, setRoleFilter] = useState<Role | "ALL">("ALL");
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listUsers();
      setUsers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    if (roleFilter === "ALL") return users;
    return users.filter((u) => u.role === roleFilter);
  }, [users, roleFilter]);

  return (
    <AdminGovernanceShell>
      <section aria-label="User access directory" className="flex flex-col gap-gutter-lg">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <Users className="w-5 h-5 text-light-secondary" aria-hidden="true" />
            <div>
              <h2 className="font-headline text-headline-md uppercase text-light-on-surface">
                ROLE &amp; ACCESS DIRECTORY
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Signed in as{" "}
                <span className="font-mono text-light-on-surface">
                  {currentUser?.name ?? "Arjun Mehta"} ({currentUser?.role ?? "ADMIN"})
                </span>
              </p>
            </div>
          </div>

          <select
            aria-label="Filter users by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as Role | "ALL")}
            className="min-h-9 rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-body text-body-sm"
          >
            <option value="ALL">All Roles ({users.length})</option>
            <option value="CONSUMER">Consumer</option>
            <option value="TECHNICIAN">Technician</option>
            <option value="OPERATOR">Operator</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={() => void loadUsers()} />
        ) : loading ? (
          <TableSkeleton rows={4} />
        ) : (
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  {["User ID", "Name", "Email", "Role", "Office / Account", "Route Access"].map(
                    (h) => (
                      <th key={h} scope="col" className="px-gutter-md py-3">
                        <span className="font-label text-label-sm uppercase text-light-on-surface-variant whitespace-nowrap">
                          {h}
                        </span>
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {filteredUsers.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  return (
                    <tr
                      key={u.id}
                      className={
                        isSelf
                          ? "bg-light-primary-container"
                          : "bg-light-surface-container-lowest hover:bg-light-surface-container-low"
                      }
                    >
                      <td className="px-gutter-md py-3.5 whitespace-nowrap font-mono text-mono-md text-light-on-surface tabular-nums">
                        {u.id}
                      </td>
                      <td className="px-gutter-md py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-gutter-xs">
                          <span className="font-body text-body-md text-light-on-surface font-medium">
                            {u.name}
                          </span>
                          {isSelf ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-light-success-container text-light-on-success-container border border-light-success font-mono text-[10px] uppercase">
                              <UserCheck className="w-3 h-3" aria-hidden="true" />
                              You
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-gutter-md py-3.5 whitespace-nowrap font-mono text-label-sm text-light-on-surface-variant">
                        {u.email}
                      </td>
                      <td className="px-gutter-md py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-label-sm uppercase ${
                            u.role === "ADMIN"
                              ? "bg-light-secondary text-light-on-secondary"
                              : u.role === "OPERATOR"
                                ? "bg-light-primary-container text-light-on-primary-container border border-light-primary"
                                : "bg-light-surface-container-low text-light-on-surface border border-light-outline-variant"
                          }`}
                        >
                          <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                          <span>{u.role}</span>
                        </span>
                      </td>
                      <td className="px-gutter-md py-3.5 whitespace-nowrap font-mono text-label-sm text-light-on-surface tabular-nums">
                        {u.office ?? u.consumer_account ?? "—"}
                      </td>
                      <td className="px-gutter-md py-3.5 font-mono text-label-sm text-light-on-surface-variant">
                        {ROLE_SCOPE[u.role]}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        )}
      </section>
    </AdminGovernanceShell>
  );
}
