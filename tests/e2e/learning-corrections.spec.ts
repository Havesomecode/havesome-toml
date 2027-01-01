import { expect, test, type Page } from "@playwright/test";

async function seedLesson(page: Page, lesson: number, historical = false) {
  await page.addInitScript(
    ({ lesson, historical }) => {
      if (localStorage.getItem("havesome-toml:progress")) return;
      localStorage.setItem(
        "havesome-toml:progress",
        JSON.stringify({
          version: 3,
          current: lesson,
          completed: historical
            ? [1]
            : Array.from({ length: lesson - 1 }, (_, index) => index + 1),
          drafts: {},
          lessons: historical
            ? {
                "1": {
                  hintLevel: 0,
                  checked: false,
                  interacted: false,
                  feedback: "In progress. Make one structural change.",
                  feedbackKind: "neutral",
                },
              }
            : {},
          capstone: {
            goal: "release",
            source: "[release]\n# enabled =\n# targets =\n# channel =",
            interacted: false,
          },
          updatedAt: 0,
        }),
      );
    },
    { lesson, historical },
  );
  await page.goto(`/#lesson-${lesson}`);
  await page.evaluate(() => document.fonts.ready);
}

for (const width of [320, 390, 1440]) {
  test(`classification controls and orientation flow fit at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await seedLesson(page, 6);
    await expect(page.getByLabel("Classify repair_me")).toBeVisible();
    const geometry = await page.locator(".literal-tile").evaluateAll((tiles) =>
      tiles.map((tile) => {
        const label = tile.querySelector("label")!;
        const select = tile.querySelector("select")!;
        const range = document.createRange();
        range.selectNodeContents(label);
        range.setEndBefore(select);
        const text = range.getBoundingClientRect();
        const control = select.getBoundingClientRect();
        const card = tile.getBoundingClientRect();
        return {
          gap: control.top - text.bottom,
          height: control.height,
          inside: control.left >= card.left && control.right <= card.right,
        };
      }),
    );
    expect(geometry).toHaveLength(8);
    for (const control of geometry) {
      expect(control.gap).toBeGreaterThanOrEqual(5);
      expect(control.height).toBeGreaterThanOrEqual(44);
      expect(control.inside).toBe(true);
    }
    await expect(page.locator(".literal-tile .type-chip")).toHaveText([
      "local date",
      "local time",
      "local date-time",
      "offset date-time",
      "local date",
      "local time",
      "local date-time",
      "string",
    ]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);

    await page.goto("/#learn");
    const flow = await page.locator(".concept-flow").evaluate((node) =>
      Array.from(node.children).map((child) => {
        const rect = child.getBoundingClientRect();
        return {
          top: rect.top,
          bottom: rect.bottom,
          center: rect.left + rect.width / 2,
        };
      }),
    );
    expect(flow).toHaveLength(5);
    for (let index = 1; index < flow.length; index++) {
      expect(flow[index]!.top).toBeGreaterThan(flow[index - 1]!.bottom);
      expect(Math.abs(flow[index]!.center - flow[0]!.center)).toBeLessThan(1);
    }
    await expect(page.locator(".concept-flow")).toContainText(
      "Configuration behavior",
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}

test("historical completion is distinct from the current unchecked draft", async ({
  page,
}) => {
  await seedLesson(page, 1, true);
  await expect(page.locator(".lesson-state")).toHaveText(
    "✓ Completed previously",
  );
  await expect(page.locator(".feedback-strip")).toContainText(
    "Completed previously. Check the current draft to verify it again.",
  );
  await expect(page.locator(".feedback-strip")).not.toContainText(
    "In progress",
  );
  await page.reload();
  await expect(page.locator(".lesson-state")).toHaveText(
    "✓ Completed previously",
  );
});

test("editing, undoing and resetting clear current success without losing earned progress", async ({
  page,
}) => {
  await seedLesson(page, 1);
  const editor = page.getByLabel("TOML source");
  await editor.fill('name = "TOML Lab"\nprivate = false\nversion = "1.1"');
  await page.getByRole("button", { name: "Check lesson" }).click();
  await expect(page.locator(".lesson-state")).toHaveText("✓ Complete");
  await editor.fill('name = "TOML Lab"\nprivate = true\nversion = "1.1"');
  await expect(page.locator(".lesson-state")).toHaveText(
    "✓ Completed previously",
  );
  await expect(page.locator(".feedback-strip")).not.toContainText(
    "private is boolean false.",
  );
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(editor).toContainText("private = false");
  await expect(page.locator(".lesson-state")).toHaveText(
    "✓ Completed previously",
  );
  await page.getByRole("button", { name: "Check lesson" }).click();
  await expect(page.locator(".lesson-state")).toHaveText("✓ Complete");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Reset lesson" }).click();
  await expect(page.locator(".lesson-state")).toHaveText(
    "✓ Completed previously",
  );
  await expect(page.getByRole("button", { name: "Next →" })).toBeEnabled();
});

test("invalid source explicitly explains the last-valid mirror and recovery", async ({
  page,
}) => {
  await seedLesson(page, 1);
  const editor = page.getByLabel("TOML source");
  const valid = await editor.inputValue();
  await editor.fill('name = "TOML Lab"\nprivate =\nversion = "1.1"');
  await expect(page.locator(".feedback-strip")).toContainText(
    "The mirror shows the last valid structure.",
  );
  await expect(page.getByText("Stale", { exact: true })).toBeVisible();
  await expect(page.locator("#source-error")).toContainText("Line 2:");
  await page.getByRole("button", { name: "Check lesson" }).click();
  await expect(page.locator(".feedback-strip")).toContainText(
    "restore the last valid source",
  );
  await page.getByRole("button", { name: "Restore last valid" }).click();
  await expect(editor).toHaveValue(valid);
  await expect(page.locator(".feedback-strip")).toContainText(
    "Last valid source restored. Check your work again.",
  );
  await expect(page.getByText("Stale", { exact: true })).toBeHidden();
});

test("an invalid starter does not claim that a valid mirror exists", async ({
  page,
}) => {
  await seedLesson(page, 2);
  await expect(page.locator(".feedback-strip")).toContainText(
    "No valid structure is available yet.",
  );
  await expect(
    page.getByRole("button", { name: "Restore last valid" }),
  ).toBeHidden();
});

test("the editor helper describes normal Tab navigation and preserves focus", async ({
  page,
}) => {
  await seedLesson(page, 1);
  const editor = page.getByLabel("TOML source");
  await editor.focus();
  await editor.press("Tab");
  const reset = page.getByRole("button", { name: "Reset lesson" });
  await expect(reset).toBeFocused();
  await expect(page.locator("#source-help")).toHaveText(
    "Tab moves to the next control. The mirror updates as you type.",
  );
  expect(
    await reset.evaluate((node) => getComputedStyle(node).outlineWidth),
  ).toBe("2px");
  await reset.press("Shift+Tab");
  await expect(editor).toBeFocused();
});

test("classification changes clear a previous successful check", async ({
  page,
}) => {
  await seedLesson(page, 6);
  for (const [path, type] of [
    ["date", "local date"],
    ["time", "local time"],
    ["local", "local date-time"],
    ["offset", "offset date-time"],
    ["birthday", "local date"],
    ["close", "local time"],
    ["meeting", "local date-time"],
    ["repair_me", "local date"],
  ]) {
    await page.getByLabel(`Classify ${path}`).selectOption(type!);
  }
  const editor = page.getByLabel("TOML source");
  await editor.fill(
    (await editor.inputValue()).replace('"2025-13-01"', "2025-12-01"),
  );
  await page.getByRole("button", { name: "Check lesson" }).click();
  await expect(page.locator(".lesson-state")).toHaveText("✓ Complete");
  await page
    .getByLabel("Classify date", { exact: true })
    .selectOption("string");
  await expect(page.locator(".lesson-state")).toHaveText(
    "✓ Completed previously",
  );
  await expect(page.locator(".feedback-strip")).not.toContainText(
    "Eight date and time literals are classified and repaired.",
  );
});

test("changing capstone goals clears success for the replaced draft", async ({
  page,
}) => {
  await seedLesson(page, 11);
  await page
    .getByLabel("TOML source")
    .fill('[release]\nenabled = true\ntargets = ["linux"]\nchannel = "stable"');
  await page.getByRole("button", { name: "Run tests" }).click();
  await expect(page.locator(".lesson-state")).toHaveText("✓ Complete");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByLabel("Project goal").selectOption("docs");
  await expect(page.locator(".lesson-state")).toHaveText(
    "✓ Completed previously",
  );
  await expect(page.locator(".feedback-strip")).not.toContainText(
    "Five capstone tests pass",
  );
  await expect(page.getByRole("button", { name: "Copy TOML" })).toBeDisabled();
});

test("capstone guidance matches multiple requirements and recognizes an empty table", async ({
  page,
}) => {
  await seedLesson(page, 11);
  await expect(page.locator(".feedback-strip")).toContainText(
    "required values, then run all five tests",
  );
  const table = page
    .locator(".test-list li")
    .filter({ hasText: "release table" });
  await expect(table).toHaveClass("pass");
  await expect(table).toContainText("release: table found.");
  await expect(page.getByRole("button", { name: "Copy TOML" })).toBeDisabled();
  await page.getByLabel("TOML source").fill("");
  await page.getByRole("button", { name: "Run tests" }).click();
  await expect(table).toHaveClass("fail");
  await expect(table).toContainText("release: table is required.");
  await expect(page.locator(".feedback-strip")).toContainText(
    "1 of 5 tests pass.",
  );
  await expect(
    page.getByRole("button", { name: "Download TOML" }),
  ).toBeDisabled();
});

// Exact version-3 record generated by the baseline during independent review.
const baselineStaleSuccess = {
  version: 3,
  current: 1,
  completed: [1],
  drafts: { "1": 'name = "TOML Lab"\nprivate = true\nversion = "1.1"' },
  lessons: {
    "1": {
      source: 'name = "TOML Lab"\nprivate = true\nversion = "1.1"',
      lastValidSource: 'name = "TOML Lab"\nprivate = true\nversion = "1.1"',
      hintLevel: 0,
      checked: true,
      feedback: "private is boolean false.",
      feedbackKind: "success",
      interacted: true,
      manipulation: {
        tiles: [
          { name: "name", table: "loose" },
          { name: "version", table: "loose" },
          { name: "url", table: "loose" },
          { name: "branch", table: "loose" },
        ],
        dependencies: ["vite", "smol-toml"],
        contributors: ["Ada", "Lin"],
        nodes: [],
      },
      terminal: { modified: true, valid: true, staged: false, steps: [] },
    },
  },
  capstone: {
    goal: "release",
    source:
      "# Build a release configuration\n[release]\n# enabled =\n# targets =\n# channel =",
    interacted: false,
  },
  updatedAt: 1791445829601,
};

async function seedSavedProgress(
  page: Page,
  saved: typeof baselineStaleSuccess,
  route = "#lesson-1",
) {
  await page.addInitScript((saved) => {
    if (!localStorage.getItem("havesome-toml:progress"))
      localStorage.setItem("havesome-toml:progress", JSON.stringify(saved));
  }, saved);
  await page.goto(`/${route}`);
}

async function expectHistoricalDraft(page: Page) {
  await expect(
    page.getByRole("textbox", { name: "TOML source", exact: true }),
  ).toHaveValue(baselineStaleSuccess.lessons["1"].source);
  await expect(page.locator(".lesson-state")).toHaveText(
    "✓ Completed previously",
  );
  await expect(page.locator(".feedback-strip")).toContainText(
    "Completed previously. Check the current draft to verify it again.",
  );
  await expect(page.locator(".feedback-strip.success")).toHaveCount(0);
  await expect(page.locator(".feedback-strip")).not.toContainText(
    "private is boolean false.",
  );
  await expect(page.getByRole("button", { name: "Next →" })).toBeEnabled();
}

for (const route of ["#lesson-1", "#learn", "#lesson-2"]) {
  test(`baseline-generated stale success is invalidated on restore and entry from ${route}`, async ({
    page,
  }) => {
    // Focusing the new lesson heading can scroll the footer during a click.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await seedSavedProgress(page, baselineStaleSuccess, route);
    if (route !== "#lesson-1")
      await page.evaluate(() => {
        location.hash = "#lesson-1";
      });
    await expectHistoricalDraft(page);
    await page.reload();
    await expectHistoricalDraft(page);
    await page.getByRole("button", { name: "Next →" }).click();
    await expect(page).toHaveURL(/#lesson-2$/);
    await page.getByRole("button", { name: "← Back" }).click();
    await expect(page).toHaveURL(/#lesson-1$/);
    await expectHistoricalDraft(page);
    await page.getByRole("button", { name: "Check lesson" }).click();
    await expect(page.locator(".feedback-strip")).toContainText(
      "Structure differs from the target",
    );
    await expect(page.locator(".lesson-state")).toHaveText(
      "✓ Completed previously",
    );
  });
}

test("Restart lesson invalidates a successful version-2 draft before persistence and reload", async ({
  page,
}) => {
  const saved = structuredClone(baselineStaleSuccess);
  saved.version = 2;
  const passingSource = saved.lessons["1"].source.replace(
    "private = true",
    "private = false",
  );
  saved.drafts["1"] = passingSource;
  saved.lessons["1"].source = passingSource;
  saved.lessons["1"].lastValidSource = passingSource;
  await seedSavedProgress(page, saved);
  // An old record cannot bind its saved check to this draft, even when it passes.
  await expect(page.locator(".lesson-state")).toHaveText(
    "✓ Completed previously",
  );
  await page.getByRole("button", { name: "Check lesson" }).click();
  await expect(page.locator(".lesson-state")).toHaveText("✓ Complete");
  await page.getByRole("button", { name: /^Hint 1\// }).click();
  await page.getByRole("button", { name: "Restart lesson" }).click();
  await expectHistoricalDraft(page);
  const persisted = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("havesome-toml:progress")!),
  );
  expect(persisted.completed).toEqual([1]);
  expect(persisted.version).toBe(3);
  expect(persisted.lessons["1"]).toMatchObject({
    source: baselineStaleSuccess.lessons["1"].source,
    checked: false,
    feedbackKind: "neutral",
    hintLevel: 0,
    interacted: false,
    manipulation: baselineStaleSuccess.lessons["1"].manipulation,
    terminal: baselineStaleSuccess.lessons["1"].terminal,
  });
  expect(persisted.lessons["1"].checkedSnapshot).toBeUndefined();
  await page.reload();
  await expectHistoricalDraft(page);
  await page.getByRole("button", { name: "Next →" }).click();
  await page.getByRole("button", { name: "← Back" }).click();
  await expectHistoricalDraft(page);
});

test("a bound successful check survives reload but not a changed stored draft", async ({
  page,
}) => {
  await seedLesson(page, 1);
  const editor = page.getByLabel("TOML source");
  await editor.fill(
    baselineStaleSuccess.lessons["1"].source.replace(
      "private = true",
      "private = false",
    ),
  );
  await page.getByRole("button", { name: "Check lesson" }).click();
  await page.reload();
  await expect(page.locator(".lesson-state")).toHaveText("✓ Complete");
  await page.evaluate((source) => {
    const saved = JSON.parse(localStorage.getItem("havesome-toml:progress")!);
    saved.lessons["1"].source = source;
    saved.drafts["1"] = source;
    localStorage.setItem("havesome-toml:progress", JSON.stringify(saved));
  }, baselineStaleSuccess.lessons["1"].source);
  await page.reload();
  await expectHistoricalDraft(page);
});
