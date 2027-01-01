import { expect, test } from "@playwright/test";

for (const path of ["/", "/toml-to-json/"]) {
  test(`opens a dropped file on ${path} without navigating`, async ({
    page,
  }) => {
    await page.goto(path);
    const input = page.getByLabel("TOML input");
    const source = 'title = "Dropped"';
    const dataTransfer = await page.evaluateHandle((text) => {
      const data = new DataTransfer();
      data.items.add(new File([text], "demo.toml", { type: "text/plain" }));
      return data;
    }, source);

    await input.dispatchEvent("dragover", { dataTransfer });
    await expect(input).toHaveClass(/file-drag-over/);
    await input.dispatchEvent("dragleave", { dataTransfer });
    await expect(input).not.toHaveClass(/file-drag-over/);

    const prevented = await page.evaluate((dataTransfer) => {
      const event = new DragEvent("drop", {
        dataTransfer,
        bubbles: true,
        cancelable: true,
      });
      return !document.body.dispatchEvent(event);
    }, dataTransfer);
    expect(prevented).toBe(true);
    await expect(input).toHaveValue("");

    await input.dispatchEvent("dragover", { dataTransfer });
    await input.dispatchEvent("drop", { dataTransfer });
    await expect(input).toHaveValue(source);
    await expect(input).toBeFocused();
    await expect(input).not.toHaveClass(/file-drag-over/);
    if (path === "/") {
      await expect(page.locator(".validator-mirror li")).toContainText(
        "Dropped",
      );
    } else {
      expect(
        JSON.parse(await page.getByLabel("JSON output").inputValue()),
      ).toEqual({ title: "Dropped" });
    }
  });
}
