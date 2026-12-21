import { expect, test } from "@playwright/test";

test.describe("URJASATHI Unified Grievance Triage E2E Flow", () => {
  test("consumer files complaint -> operator/admin escalates DEMO-101 -> audit log updated", async ({
    page,
  }) => {
    // 1. Consumer signs in -> /home -> /file-complaint
    await page.goto("/login");
    await page.getByRole("tab", { name: "Consumer" }).click();
    await page
      .getByLabel(/Email or Consumer Number/i)
      .fill("consumer@demo.urjasathi.in");
    await page.getByLabel(/^Password$/i).fill("demo123");
    await page.getByRole("button", { name: /^Sign in as Consumer$/i }).click();
    await expect(page).toHaveURL(/\/home/);

    await page.getByRole("link", { name: /File Complaint/i }).first().click();
    await expect(page).toHaveURL(/\/file-complaint/);

    // Verify EN/HI toggle in unified ConsumerShell header
    await page.getByRole("button", { name: "हिं" }).click();
    await expect(
      page.getByRole("heading", { name: "अपनी समस्या बताएं" })
    ).toBeVisible();
    await page.getByRole("button", { name: "EN", exact: true }).click();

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

    // Sign out as Consumer and log in as Admin
    await page.request.post("/api/auth/logout");
    await page.goto("/login");
    await page.getByRole("tab", { name: "Admin" }).click();
    await page
      .getByLabel(/Email or Consumer Number/i)
      .fill("admin@demo.urjasathi.in");
    await page.getByLabel(/^Password$/i).fill("demo123");
    await page.getByRole("button", { name: /^Sign in as Admin$/i }).click();
    await expect(page).toHaveURL(/\/admin\/model/);

    const sidebar = page.getByRole("complementary", {
      name: /Sidebar navigation/i,
    });
    await sidebar.getByRole("link", { name: /^Complaints/i }).click();
    await expect(page).toHaveURL(/\/queue/);
    await page.getByText("DEMO-101").first().click();
    await page.getByRole("link", { name: /Full View/i }).click();
    await expect(page).toHaveURL(/\/complaints\/DEMO-101/);
    await expect(
      page.getByRole("alert").filter({ hasText: /SAFETY PRIORITY/i })
    ).toBeVisible();

    // Escalate DEMO-101 with confirmation dialog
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

    await sidebar.getByRole("link", { name: /Audit log/i }).click();
    await expect(page).toHaveURL(/\/admin\/audit/);
    await expect(page.locator("tbody").getByText("DEMO-101").first()).toBeVisible();
    await expect(page.locator("tbody").getByText("Escalated").first()).toBeVisible();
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

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      for (const pub of ["/", "/login", "/account-recovery"]) {
        await page.goto(pub, { waitUntil: "domcontentloaded" });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(overflow, `Overflow on ${pub} at ${vp.width}px`).toBeLessThanOrEqual(2);
      }
    }

    // Consumer routes
    await page.goto("/login");
    await page.getByRole("tab", { name: "Consumer" }).click();
    await page
      .getByLabel(/Email or Consumer Number/i)
      .fill("consumer@demo.urjasathi.in");
    await page.getByLabel(/^Password$/i).fill("demo123");
    await page.getByRole("button", { name: /^Sign in as Consumer$/i }).click();
    await expect(page).toHaveURL(/\/home/);

    for (const vp of [viewports[0], viewports[2]]) {
      await page.setViewportSize(vp);
      for (const route of [
        "/home",
        "/file-complaint",
        "/my-complaints",
        "/interruptions",
        "/outage-map",
        "/notifications",
        "/profile",
      ]) {
        await page.goto(route, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(250);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(overflow, `Overflow on ${route} at ${vp.width}px`).toBeLessThanOrEqual(2);
      }
    }

    // Technician routes
    await page.request.post("/api/auth/logout");
    await page.goto("/login");
    await page.getByRole("tab", { name: "Technician" }).click();
    await page
      .getByLabel(/Email or Consumer Number/i)
      .fill("technician@demo.urjasathi.in");
    await page.getByLabel(/^Password$/i).fill("demo123");
    await page.getByRole("button", { name: /^Sign in as Technician$/i }).click();
    await expect(page).toHaveURL(/\/technician/);

    await page.setViewportSize(viewports[0]);
    for (const route of [
      "/technician",
      "/technician/schedule",
      "/technician/map",
      "/technician/profile",
    ]) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(250);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow, `Overflow on ${route} at 375px`).toBeLessThanOrEqual(2);
    }

    // Admin/Operator routes
    await page.request.post("/api/auth/logout");
    await page.goto("/login");
    await page.getByRole("tab", { name: "Admin" }).click();
    await page
      .getByLabel(/Email or Consumer Number/i)
      .fill("admin@demo.urjasathi.in");
    await page.getByLabel(/^Password$/i).fill("demo123");
    await page.getByRole("button", { name: /^Sign in as Admin$/i }).click();
    await expect(page).toHaveURL(/\/admin\/model/);

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      for (const route of [
        "/dashboard",
        "/queue",
        "/complaints/DEMO-101",
        "/safety",
        "/outage-monitoring",
        "/interruption-calendar",
        "/analytics",
        "/admin/model",
        "/admin/audit",
        "/admin/users",
      ]) {
        await page.goto(route, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(300);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(overflow, `Overflow on ${route} at ${vp.width}px`).toBeLessThanOrEqual(2);
      }
    }

    expect(pageErrors).toEqual([]);
  });
});
