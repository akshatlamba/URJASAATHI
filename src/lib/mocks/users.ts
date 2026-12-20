import type { Role, User } from "../types";

export interface DemoUserRecord extends User {
  password: string;
  helperLabel: string;
}

export const DEMO_USERS: readonly DemoUserRecord[] = [
  {
    id: "USR-CON-01",
    name: "Ravi Kumar",
    email: "consumer@demo.urjasathi.in",
    password: "demo123",
    role: "CONSUMER",
    consumer_account: "4821 7730 15",
    helperLabel: "Consumer • 4821 7730 15",
  },
  {
    id: "USR-OPR-01",
    name: "Neha Sharma",
    email: "operator@demo.urjasathi.in",
    password: "demo123",
    role: "OPERATOR",
    office: "Sector 14 Sub-Division",
    helperLabel: "Operator • Sector 14 Sub-Division",
  },
  {
    id: "USR-ADM-01",
    name: "Arjun Mehta",
    email: "admin@demo.urjasathi.in",
    password: "demo123",
    role: "ADMIN",
    office: "System Admin",
    helperLabel: "Admin • System Admin",
  },
  {
    id: "USR-TEC-01",
    name: "Rajesh Kumar",
    email: "technician@demo.urjasathi.in",
    password: "demo123",
    role: "TECHNICIAN",
    office: "Sector 14 Field Crew",
    helperLabel: "Technician • Sector 14 Field Crew",
  },
];

export interface AuthValidationResult {
  ok: boolean;
  user?: User;
  error?: string;
  code?: "INVALID_CREDENTIALS" | "ROLE_MISMATCH";
}

function roleDisplayLabel(role: Role): string {
  if (role === "CONSUMER") return "a Consumer";
  if (role === "OPERATOR") return "an Operator";
  if (role === "TECHNICIAN") return "a Technician";
  return "an Admin";
}

/**
 * Validate demo credentials by email or consumer account number, enforcing
 * role-mismatch feedback when credentials belong to a different role.
 */
export function validateMockCredentials(
  identifier: string,
  password: string,
  selectedRole: Role
): AuthValidationResult {
  const normalizedId = identifier.trim().toLowerCase();
  const compactDigits = normalizedId.replace(/\s+/g, "");

  if (!normalizedId || !password) {
    return {
      ok: false,
      code: "INVALID_CREDENTIALS",
      error: "Incorrect email or password",
    };
  }

  const matched = DEMO_USERS.find((u) => {
    const emailMatch = u.email.toLowerCase() === normalizedId;
    const acctMatch =
      u.consumer_account &&
      u.consumer_account.replace(/\s+/g, "").toLowerCase() === compactDigits;
    return emailMatch || acctMatch;
  });

  if (!matched || matched.password !== password) {
    return {
      ok: false,
      code: "INVALID_CREDENTIALS",
      error: "Incorrect email or password",
    };
  }

  if (matched.role !== selectedRole) {
    return {
      ok: false,
      code: "ROLE_MISMATCH",
      error: `This account is not ${roleDisplayLabel(selectedRole)} account`,
    };
  }

  // Strip password before returning User
  const user: User = {
    id: matched.id,
    name: matched.name,
    email: matched.email,
    role: matched.role,
    office: matched.office,
    consumer_account: matched.consumer_account,
  };

  return { ok: true, user };
}
