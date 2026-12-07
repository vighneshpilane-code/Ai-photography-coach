import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("AI Personal Photography Coach E2E & A11y", () => {
  test("Landing page renders hero, passes axe accessibility audit, and has low CLS", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /See Your Style/i })).toBeVisible();

    const cls = await page.evaluate(() => {
      return new Promise<number>((resolve) => {
        let total = 0;
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as Array<
            PerformanceEntry & { value?: number; hadRecentInput?: boolean }
          >) {
            if (!entry.hadRecentInput) {
              total += entry.value ?? 0;
            }
          }
        });
        observer.observe({ type: "layout-shift", buffered: true });
        setTimeout(() => {
          observer.disconnect();
          resolve(total);
        }, 400);
      });
    });
    expect(cls).toBeLessThan(0.05);

    const axeResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(axeResults.violations).toEqual([]);
  });

  test("Guided /demo flow runs without API key and completes Before/After retake", async ({
    page,
  }) => {
    await page.goto("/demo");
    await expect(page.getByText(/Guided Judge Demo Mode/i)).toBeVisible();
    await expect(page.getByRole("heading", { name: /Coach Direction/i })).toBeVisible();

    // Wait for initial sample analysis
    await expect(page.getByText(/#1 Next Move/i)).toBeVisible({ timeout: 10000 });

    // Trigger simulated retake -> Before/After
    await page.getByRole("button", { name: /Simulate Improved Retake/i }).click();
    await expect(page.getByRole("heading", { name: /Before & After Progress/i })).toBeVisible({
      timeout: 10000,
    });
    await expect(page.getByLabel(/Compare before and after photo slider/i)).toBeVisible();
  });

  test("App consent -> onboarding -> AI-off offline mode -> coaching -> delete everything", async ({
    page,
  }) => {
    let coachApiCalled = false;
    await page.route("**/api/coach", (route) => {
      coachApiCalled = true;
      return route.continue();
    });

    await page.goto("/app");
    await expect(page.getByRole("heading", { name: /Your Camera, Your Rules/i })).toBeVisible();

    // Keep AI turned OFF -> On-Device Only Mode
    await expect(page.getByText(/On-Device Only Mode/i)).toBeVisible();
    await page.getByRole("button", { name: /Continue to Studio/i }).click();

    // Onboarding
    await expect(page.getByRole("heading", { name: /Dial In Your Style DNA/i })).toBeVisible();
    await page.getByRole("button", { name: /Enter Viewfinder/i }).click();

    // Test sample image inside Studio with zero network AI calls
    await page.getByRole("button", { name: /Backlit Portrait/i }).click();
    await expect(page.getByText(/#1 Next Move/i)).toBeVisible({ timeout: 10000 });
    expect(coachApiCalled).toBe(false);

    // Delete everything returns cleanly to Consent screen
    await page.getByRole("button", { name: /Delete All/i }).click();
    await expect(page.getByRole("heading", { name: /Your Camera, Your Rules/i })).toBeVisible();
  });

  test("Denied camera permission gracefully degrades to upload/sample mode", async ({
    browser,
  }) => {
    const context = await browser.newContext({ permissions: [] });
    const page = await context.newPage();

    await page.addInitScript(() => {
      Object.defineProperty(navigator, "mediaDevices", {
        value: {
          getUserMedia: () =>
            Promise.reject(new DOMException("Permission denied", "NotAllowedError")),
        },
        configurable: true,
      });
    });

    await page.goto("/app");
    await page.getByRole("switch", { name: /Camera Access/i }).click();
    await page.getByRole("button", { name: /Continue to Studio/i }).click();
    await page.getByRole("button", { name: /Enter Viewfinder/i }).click();

    await expect(page.getByText(/Camera permission was denied/i)).toBeVisible({ timeout: 8000 });
    await context.close();
  });

  test("Reduced motion & secondary routes (/privacy, /about) pass accessibility", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });

    for (const route of ["/privacy", "/about"]) {
      await page.goto(route);
      const axeResults = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
        .analyze();
      expect(axeResults.violations).toEqual([]);
    }
  });
});
