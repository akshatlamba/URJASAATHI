import { expect, test, type Page } from "@playwright/test";

type RoleTab = "Consumer" | "Operator" | "Technician" | "Admin";

async function signInWithDemo(
  page: Page,
  roleTab: RoleTab,
  email: string,
  password = "demo123"
) {
  await page.goto("/login");
  await page.getByRole("tab", { name: roleTab }).click();
  await page.getByLabel(/Email or Consumer Number/i).fill(email);
  await page.getByLabel(/^Password$/i).fill(password);
  await page.getByRole("button", { name: new RegExp(`^Sign in as ${roleTab}$`, "i") }).click();
}

async function signOutViaSidebar(page: Page) {
  const sidebar = page.getByRole("complementary", {
    name: /Sidebar navigation/i,
  });
  await sidebar.getByRole("button", { name: /Sign out/i }).click();
  const dialog = page.getByRole("alertdialog", {
    name: /Sign out of URJASATHI/i,
  });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /^Sign out$/i }).click();
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByText("Signed out")).toBeVisible();
}

async function signOutViaProfilePage(page: Page, profilePath: string) {
  await page.goto(profilePath);
  await page.getByRole("button", { name: /Sign out/i }).click();
  const dialog = page.getByRole("alertdialog", {
    name: /Sign out of URJASATHI/i,
  });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /^Sign out$/i }).click();
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByText("Signed out")).toBeVisible();
}

test.describe("Unified 4-Role Auth, RBAC & Collapsing Sidebar", () => {
  test("1. Each demo account logs in and lands on its own portal", async ({
    page,
  }) => {
    // Welcome page shows all 3 portal cards
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Consumer Portal/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Operator Portal/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Field Technician Portal/i })).toBeVisible();

    // Consumer -> /home
    await signInWithDemo(page, "Consumer", "consumer@demo.urjasathi.in");
    await expect(page).toHaveURL(/\/home/);
    await expect(page.getByText("4821 7730 15")).toBeVisible();
    await signOutViaProfilePage(page, "/profile");

    // Technician -> /technician
    await signInWithDemo(page, "Technician", "technician@demo.urjasathi.in");
    await expect(page).toHaveURL(/\/technician/);
    await expect(page.getByText("Rajesh Kumar")).toBeVisible();
    await signOutViaProfilePage(page, "/technician/profile");

    // Operator -> /dashboard
    await signInWithDemo(page, "Operator", "operator@demo.urjasathi.in");
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(
      page.getByRole("heading", { name: /OPERATOR CONTROL DESK/i })
    ).toBeVisible();
    await signOutViaSidebar(page);

    // Admin -> /admin/model
    await signInWithDemo(page, "Admin", "admin@demo.urjasathi.in");
    await expect(page).toHaveURL(/\/admin\/model/);
    await expect(
      page.getByRole("heading", { name: /MODEL GOVERNANCE & AUDIT/i })
    ).toBeVisible();
  });

  test("2 & 3. Role access redirects show access toast", async ({ page }) => {
    // Consumer visiting /dashboard -> /home + toast
    await signInWithDemo(page, "Consumer", "consumer@demo.urjasathi.in");
    await expect(page).toHaveURL(/\/home/);

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/home/);
    await expect(
      page.getByRole("alert").filter({
        hasText: /You do not have access to that page/i,
      })
    ).toBeVisible();

    await signOutViaProfilePage(page, "/profile");

    // Operator visiting /admin/model -> /dashboard + toast
    await signInWithDemo(page, "Operator", "operator@demo.urjasathi.in");
    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto("/admin/model");
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(
      page.getByRole("alert").filter({
        hasText: /You do not have access to that page/i,
      })
    ).toBeVisible();
  });

  test("4. Unauthenticated visit to /queue redirects to /login?next=/queue and returns after login", async ({
    page,
  }) => {
    await page.goto("/queue");
    await expect(page).toHaveURL(/\/login\?next=%2Fqueue/);

    await page.getByRole("tab", { name: "Operator" }).click();
    await page
      .getByLabel(/Email or Consumer Number/i)
      .fill("operator@demo.urjasathi.in");
    await page.getByLabel(/^Password$/i).fill("demo123");
    await page.getByRole("button", { name: /^Sign in as Operator$/i }).click();

    await expect(page).toHaveURL(/\/queue/);
    await expect(
      page.getByRole("heading", { name: /GRIEVANCE TRIAGE WORKBENCH/i })
    ).toBeVisible();
  });

  test("5. Wrong password and role mismatch show exact error banners", async ({
    page,
  }) => {
    await signInWithDemo(
      page,
      "Operator",
      "operator@demo.urjasathi.in",
      "wrong-pass"
    );
    await expect(
      page.getByRole("alert").filter({ hasText: /Incorrect email or password/i })
    ).toBeVisible();

    await signInWithDemo(
      page,
      "Operator",
      "consumer@demo.urjasathi.in",
      "demo123"
    );
    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: /This account is not an Operator account/i })
    ).toBeVisible();
  });

  test("6. Collapsing sidebar toggles, persists after reload, keeps safety badge, and scopes by role", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    await signInWithDemo(page, "Operator", "operator@demo.urjasathi.in");
    await expect(page).toHaveURL(/\/dashboard/);

    const sidebar = page.getByRole("complementary", {
      name: /Sidebar navigation/i,
    });
    await expect(sidebar).toHaveAttribute("data-expanded", "true");
    await expect(sidebar.getByText("Safety alerts")).toBeVisible();
    await expect(sidebar.getByText("Model performance")).toHaveCount(0);
    await expect(sidebar.getByTestId("expanded-safety-badge")).toBeVisible();

    await sidebar.getByRole("button", { name: /Collapse sidebar/i }).click();
    await expect(sidebar).toHaveAttribute("data-expanded", "false");
    await expect(sidebar.getByTestId("collapsed-safety-badge")).toBeVisible();

    await page.reload();
    await expect(sidebar).toHaveAttribute("data-expanded", "false");
    await expect(sidebar.getByTestId("collapsed-safety-badge")).toBeVisible();

    await page.keyboard.press("[");
    await expect(sidebar).toHaveAttribute("data-expanded", "true");
  });

  test("7. Sign out clears session and blocks Back button from re-entering protected page", async ({
    page,
  }) => {
    await signInWithDemo(page, "Operator", "operator@demo.urjasathi.in");
    await expect(page).toHaveURL(/\/dashboard/);
    await page.goto("/queue");
    await expect(page).toHaveURL(/\/queue/);

    await signOutViaSidebar(page);

    await page.goBack();
    await expect(page).toHaveURL(/\/login/);
  });
});
