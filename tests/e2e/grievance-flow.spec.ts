import { expect, test } from "@playwright/test";

test.describe("URJASATHI Grievance Triage E2E Flow", () => {
  test("consumer files complaint -> operator reviews & escalates DEMO-101 -> admin sees audit log", async ({
    page,
  }) => {
    // 1. Consumer signs in and files a complaint (testing Hindi/English toggle)
    await page.goto("/login");
    await page.getByRole("tab", { name: "Consumer" }).click();
    await page
      .getByLabel(/Email or consumer number/i)
      .fill("consumer@demo.urjasathi.in");
    await page.getByLabel(/^Password$/i).fill("demo123");
    await page.getByRole("button", { name: /^Sign in$/i }).click();
    await expect(page).toHaveURL(/\/file-complaint/);

    await page.getByRole("button", { name: "हिन्दी" }).click();
    await expect(
      page.getByRole("heading", { name: "अपनी समस्या बताएं" })
    ).toBeVisible();
    await page.getByRole("button", { name: "English" }).click();

    await page
      .getByLabel(/Describe the problem in your own words/i)
      .fill("Transformer oil leak and sparks near Sector 14 Primary School");

    await page.getByRole("button", { name: /Submit Complaint/i }).click();

    const statusToast = page.getByRole("status").filter({
      hasText: /Complaint logged:/i,
    });
    await expect(statusToast).toBeVisible({ timeout: 10000 });
    const toastText = await statusToast.textContent();
    const idMatch = toastText?.match(/DEMO-\d+/);
    expect(idMatch).not.toBeNull();
    const createdId = idMatch![0];

    await page
      .getByRole("link", {
        name: new RegExp(`Track Complaint Status.*${createdId}`),
      })
      .click();
    await expect(page).toHaveURL(new RegExp(`/track/${createdId}`));
    await expect(page.getByText(createdId).first()).toBeVisible();

    // Sign out as Consumer and sign in as Admin (who has both Operator & Admin access)
    const sidebar = page.getByRole("complementary", {
      name: /Sidebar navigation/i,
    });
    await sidebar.getByRole("button", { name: /Sign out/i }).click();
    await page
      .getByRole("alertdialog", { name: /Sign out of URJASATHI/i })
      .getByRole("button", { name: /^Sign out$/i })
      .click();
    await expect(page).toHaveURL(/\/login/);

    await page.getByRole("tab", { name: "Admin" }).click();
    await page
      .getByLabel(/Email or consumer number/i)
      .fill("admin@demo.urjasathi.in");
    await page.getByLabel(/^Password$/i).fill("demo123");
    await page.getByRole("button", { name: /^Sign in$/i }).click();
    await expect(page).toHaveURL(/\/admin\/model/);

    // Go to /queue via sidebar and confirm DEMO-101 is visible
    await sidebar.getByRole("link", { name: /^Queue/i }).click();
    await expect(page).toHaveURL(/\/queue/);
    await page.getByText("DEMO-101").first().click();
    await page.getByRole("link", { name: /Full View/i }).click();
    await expect(page).toHaveURL(/\/complaints\/DEMO-101/);
    await expect(
      page.getByRole("alert").filter({ hasText: /SAFETY PRIORITY/i })
    ).toBeVisible();

    // Escalate DEMO-101 with confirmation step
    await page.getByRole("button", { name: /^Escalate/i }).click();
    const confirmDialog = page.getByRole("alertdialog", {
      name: /Confirm safety escalation/i,
    });
    await expect(confirmDialog).toBeVisible();
    await confirmDialog
      .getByRole("button", { name: /Confirm Escalate/i })
      .click();

    await expect(
      page.getByRole("status").filter({
        hasText: /Escalated decision recorded for DEMO-101/i,
      })
    ).toBeVisible({ timeout: 10000 });

    // Verify audit log records escalation by Arjun Mehta
    await sidebar.getByRole("link", { name: /Audit log/i }).click();
    await expect(page).toHaveURL(/\/admin\/audit/);
    await expect(
      page.locator("tbody").getByText("DEMO-101").first()
    ).toBeVisible();
    await expect(
      page.locator("tbody").getByText("Escalated").first()
    ).toBeVisible();
  });

  test("responsive & zero-overflow check across 375, 768, and 1280 px", async ({
    page,
  }) => {
    const viewports = [
      { width: 375, height: 812 },
      { width: 768, height: 1024 },
      { width: 1280, height: 800 },
    ];
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    // Check /login unauthenticated
    for (const vp of viewports) {
      await page.setViewportSize(vp);
      await page.goto("/login", { waitUntil: "domcontentloaded" });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow, `Overflow on /login at ${vp.width}px`).toBeLessThanOrEqual(2);
    }

    // Consumer routes
    await page.goto("/login");
    await page.getByRole("tab", { name: "Consumer" }).click();
    await page
      .getByLabel(/Email or consumer number/i)
      .fill("consumer@demo.urjasathi.in");
    await page.getByLabel(/^Password$/i).fill("demo123");
    await page.getByRole("button", { name: /^Sign in$/i }).click();
    await expect(page).toHaveURL(/\/file-complaint/);

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      for (const route of ["/file-complaint", "/track/DEMO-101", "/my-complaints"]) {
        await page.goto(route, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(350);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(overflow, `Overflow on ${route} at ${vp.width}px`).toBeLessThanOrEqual(2);
      }
    }

    // Clear cookie via logout and log in as Admin for operator + admin routes
    await page.request.post("/api/auth/logout");
    await page.goto("/login");
    await page.getByRole("tab", { name: "Admin" }).click();
    await page
      .getByLabel(/Email or consumer number/i)
      .fill("admin@demo.urjasathi.in");
    await page.getByLabel(/^Password$/i).fill("demo123");
    await page.getByRole("button", { name: /^Sign in$/i }).click();
    await expect(page).toHaveURL(/\/admin\/model/);

    const adminRoutes = [
      "/dashboard",
      "/queue",
      "/complaints/DEMO-101",
      "/safety",
      "/analytics",
      "/admin/model",
      "/admin/audit",
      "/admin/users",
    ];
    for (const vp of viewports) {
      await page.setViewportSize(vp);
      for (const route of adminRoutes) {
        await page.goto(route, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(400);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(overflow, `Overflow on ${route} at ${vp.width}px`).toBeLessThanOrEqual(2);
      }
    }

    expect(pageErrors).toEqual([]);
  });
});
