import { expect, test } from "@playwright/test";

// Keep one file pending until the reader has reached the point under test.
async function openWhileLoading(page, address, file) {
  const { promise, resolve } = Promise.withResolvers();
  await page.route(file, async (route) => {
    await promise;
    await route.continue();
  });
  const requested = page.waitForRequest(file);
  await page.goto(address);
  await requested;
  return resolve;
}

test("the last verse asked for wins while the Gospel loads", async ({ page }) => {
  const release = await openWhileLoading(page, "/#en/john/3/16", "/data/john/verses.json");
  await expect(page).toHaveURL(/#john\/3\/16$/);
  await page.goto("/#john/20/5");
  await expect(page.locator("#reference")).toHaveValue("20:5");
  release();
  await expect(page.locator("#verse-20-5.is-target")).toBeInViewport();

  await page.goto("/#john");
  await expect(page.locator("h1")).toBeInViewport();
  await expect(page.locator("#reference")).toHaveValue("");
});

for (const [lang, letters, text] of [
  ["es", "a", "αἀ"],
  ["pl", "ał", "αἀł"],
]) {
  test(`a verse's address opens at the verse, in its typeface, with nothing else shown before (${lang})`, async ({
    page,
  }) => {
    // The fonts arrive later than the script and the texts.
    await page.route("**/*.woff2", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 400));
      await route.continue();
    });
    // Looked at each time the page changes, before it can be painted.
    await page.addInitScript(([letters, text]) => {
      window.faults = [];
      const ready = (face, sample) => document.fonts.check(`${face} 16px "EB Garamond"`, sample);
      new MutationObserver(() => {
        if (document.querySelector(".masthead") && !(ready("400", letters) && ready("italic 400", letters))) {
          window.faults.push("the head in another typeface");
        }
        const verse = document.querySelector("#verse-1-20");
        if (verse) {
          const { top, bottom } = verse.getBoundingClientRect();
          if (!ready("400", text)) {
            window.faults.push("the text in another typeface");
          }
          if (top < 0 || bottom > window.innerHeight) {
            window.faults.push(`the verse at ${Math.round(top)}`);
          }
        }
      }).observe(document, { childList: true, subtree: true });
    }, [letters, text]);
    await page.goto(`/#${lang}/matthew/1/20`);
    await expect(page.locator("#verse-1-20.is-target")).toBeInViewport();
    expect(await page.evaluate(() => window.faults)).toEqual([]);
  });
}

test("the text shows all the same when its typeface does not arrive", async ({ page }) => {
  await page.route("**/*.woff2", () => {});
  await page.goto("/#es/matthew/1/20", { waitUntil: "commit" });
  await expect(page.locator("#verse-1-20.is-target")).toBeInViewport();
});

test("the commentary leaves the verse in place on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  await page.addInitScript(() => {
    localStorage.setItem("euangelia:settings", JSON.stringify({ catena: true }));
  });
  const release = await openWhileLoading(page, "/#es/matthew/26/65", "/data/matthew/catena.es.json");
  const verse = page.locator("#verse-26-65");
  await expect(verse).toBeInViewport();
  await page.evaluate(() => document.fonts.ready);
  const before = await verse.boundingBox();
  release();
  await expect(page.locator(".note-marker").first()).toBeVisible();
  expect((await verse.boundingBox()).y).toBeCloseTo(before.y, 0);
});

test("the reader resumes where it left off, even with the three texts stacked", async ({ page }) => {
  await page.goto("/#en/john/6/51");
  await expect(page.locator("#verse-6-51")).toBeInViewport();
  // The reader saves the verse at the top once scrolling has stopped.
  const place = () => page.evaluate(() => JSON.parse(localStorage.getItem("euangelia:place")));
  await expect.poll(place).toMatchObject({ gospel: "john", chapter: 6 });
  const row = `#verse-6-${(await place()).verse}`;

  await page.setViewportSize({ width: 375, height: 780 });
  await expect(page.locator(".parallel-header").first()).toBeHidden();
  await expect(page.locator(row)).toBeInViewport();

  const visit = await page.context().newPage();
  await visit.setViewportSize({ width: 375, height: 780 });
  await visit.goto("/");
  await expect(visit.locator(row)).toBeInViewport();
});

test("Back from the full Gospel restores the Mass chosen for Christmas", async ({ page }) => {
  await page.goto("/#en/2026-12-25");
  const dawn = page.getByRole("button", { name: /Mass at Dawn/ });
  const context = page.getByRole("link", { name: "Read it in context" });
  await dawn.click();
  await expect(context).toHaveAttribute("href", "#luke/2/15");
  await context.click();
  await expect(page.locator("#verse-2-15.is-target")).toBeInViewport();

  await page.goBack();
  await expect(page).toHaveURL(/#2026-12-25$/);
  await expect(dawn).toHaveAttribute("aria-pressed", "true");
  await expect(context).toHaveAttribute("href", "#luke/2/15");
});

test("today's Gospel changes at local midnight", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-25T23:55:00+01:00") });
  await page.goto("/#en/today");
  const date = page.getByLabel("Date", { exact: true });
  await expect(date).toHaveValue("2026-12-25");
  await page.getByRole("button", { name: /Mass at Dawn/ }).click();
  await expect(page.locator("#verse-2-15")).toBeVisible();

  await page.clock.fastForward(6 * 60 * 1000);
  await expect(date).toHaveValue("2026-12-26");
  await expect(page.locator(".daily-context")).toHaveAttribute("href", "#matthew/10/17");
  await expect(page.locator("#verse-10-17")).toBeVisible();
  await expect(page).toHaveURL(/#today$/);
});

test("a verse link on a chapter page clears the column headings", async ({ page }) => {
  await page.goto("/juan/3/#v7");
  await page.evaluate(() => document.fonts.ready);
  const verse = page.locator("#v7");
  await expect(verse).toBeInViewport();
  const header = await page.locator(".parallel-header").first().boundingBox();
  expect((await verse.boundingBox()).y).toBeGreaterThanOrEqual(header.y + header.height);

  await page.getByRole("link", { name: /Abrir en el lector/ }).first().click();
  await expect(page).toHaveURL(/#john\/3$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.locator("#chapter-3")).toBeInViewport();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("a chapter chosen is there at once, without gliding over the text between", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#en/matthew/1");
  await expect(page.locator("#chapter-1")).toBeInViewport();
  for (const chapter of [28, 2]) {
    const [atOnce, inTheEnd] = await page.evaluate(async (chapter) => {
      const top = () => Math.round(document.getElementById(`chapter-${chapter}`).getBoundingClientRect().top);
      document.querySelector(`.chapter-chip:nth-child(${chapter})`).click();
      const atOnce = top();
      await new Promise((resolve) => setTimeout(resolve, 500));
      return [atOnce, top()];
    }, chapter);
    await expect(page.locator(`#chapter-${chapter}`)).toBeInViewport();
    expect(Math.abs(atOnce - inTheEnd)).toBeLessThanOrEqual(2);
  }
});

test("the reader recovers from invalid settings and keeps a new choice of columns", async ({ page }) => {
  await page.goto("/juan/3/");
  await page.evaluate(() => {
    const settings = { welcomed: true, columns: false, vernacular: { toString: null } };
    localStorage.setItem("euangelia:settings", JSON.stringify(settings));
  });
  await page.goto("/");
  const verse = page.locator("#verse-3-16");
  await expect(verse.locator("article")).toHaveCount(3);
  await page.getByRole("button", { name: "Greek", exact: true }).click();
  const reference = page.getByRole("textbox", { name: /Go to a chapter and verse/ });
  await reference.fill("3:16");
  await reference.press("Enter");
  await expect(page).toHaveURL(/#john\/3\/16$/);
  await expect(verse).toBeInViewport();

  await page.reload();
  await expect(verse).toBeInViewport();
  await expect(verse.locator("article")).toHaveCount(2);
  await expect(verse.locator(".greek-text")).toHaveCount(0);
});

test("the languages at the foot unfold the links to each Gospel, without script too", async ({ browser }) => {
  for (const javaScriptEnabled of [true, false]) {
    const context = await browser.newContext({ javaScriptEnabled });
    const page = await context.newPage();
    await page.goto("/#es/john/3");
    const link = page.getByRole("link", { name: "Łukasz" });
    const languages = page.getByText("Español · Deutsch · English · Français · Italiano · Polski");
    await expect(languages).toBeVisible();
    await expect(link).toBeHidden();
    await languages.click();
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", "/pl/lukasz/");
    await context.close();
  }
});

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 375, height: 667 },
]) {
  test(`the seal opens the credits over the page, which stays still (${viewport.width})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/#es/luke/24");
    await expect(page.locator("#verse-24-53")).toBeVisible();
    const seal = page.getByRole("button", { name: "Créditos y contacto" });
    const credits = page.getByRole("dialog", { name: "Créditos y contacto" });
    await expect(credits).toHaveCount(0);
    await expect(page.getByRole("link", { name: "contacto@euangelia.org" })).toHaveCount(0);

    await seal.click();
    const scrolled = await page.evaluate(() => window.scrollY);
    await expect(credits).toBeVisible();
    await expect(credits.getByRole("link", { name: "contacto@euangelia.org" })).toBeInViewport();
    await expect(credits.getByRole("link", { name: "Instagram" })).toBeVisible();
    await expect(credits.getByRole("link", { name: "Índice de capítulos" })).toHaveAttribute("href", "/lucas/");
    await expect(credits.getByRole("heading", { name: "Fuentes y licencias" })).toBeVisible();
    await expect(credits.locator(".sources dt")).toHaveCount(12);

    // The way out stays in view down to the last line.
    const version = credits.locator(".version");
    await expect(version).toHaveText(/^Euangelia \d+\.\d+\.\d+\s· Última revisión: \d/);
    await version.scrollIntoViewIfNeeded();
    await expect(version).toBeInViewport();
    await expect(credits.getByRole("button", { name: "Cerrar" })).toBeInViewport();
    await credits.getByRole("button", { name: "Cerrar" }).click();
    await expect(credits).toHaveCount(0);
    await expect(seal).toBeFocused();

    // Escape closes it too, and a click outside it.
    await seal.press("Enter");
    await expect(credits).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(credits).toHaveCount(0);
    await seal.click();
    await expect(credits).toBeVisible();
    await page.mouse.click(4, 4);
    await expect(credits).toHaveCount(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);

    // The index lists the chapters of the Gospel being read.
    await seal.click();
    await credits.getByRole("link", { name: "Índice de capítulos" }).click();
    await expect(page).toHaveURL(/\/lucas\/$/);
    await expect(page.locator(".chapter-index a")).toHaveCount(24);
  });
}

test("the emblem unfolds and folds at the foot of the page without moving what is over it", async ({ page }) => {
  await page.goto("/#es/john/21");
  await expect(page.locator("#verse-21-25")).toBeVisible();
  const summary = page.locator(".emblem summary");
  const at = () =>
    page.evaluate(() => {
      const top = (selector) => Math.round(document.querySelector(selector).getBoundingClientRect().top);
      return { verse: top("#verse-21-25"), emblem: top(".emblem summary"), seal: top(".colophon") };
    });
  const toFoot = () => page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await toFoot();
  const closed = await at();
  await summary.click();
  await expect(page.getByText("Laus Deo, Virginique Matri.")).toBeInViewport();
  const open = await at();
  expect(open).toMatchObject({ verse: closed.verse, emblem: closed.emblem });
  expect(open.seal).toBeGreaterThan(closed.seal);

  // Folded at the very foot, the page is no shorter.
  await toFoot();
  await summary.click();
  await expect(page.getByText("Laus Deo, Virginique Matri.")).toBeHidden();
  expect(await at()).toEqual(closed);

  // A browser that scrolls the page as it unfolds is set right.
  await page.evaluate(() => {
    const emblem = document.querySelector(".emblem");
    window.scrollBy(0, -200);
    new MutationObserver(() => window.scrollBy(0, 75)).observe(emblem, { attributeFilter: ["open"] });
  });
  const before = await at();
  await summary.click();
  await expect.poll(at).toMatchObject({ verse: before.verse, emblem: before.emblem });
});

test("the emblem at the foot unfolds its words, in the language of the reader", async ({ page }) => {
  await page.goto("/#es/john/3");
  const emblem = page.getByAltText("L.D.V.M.");
  const latin = page.getByText("Laus Deo, Virginique Matri.");
  await expect(emblem).toBeVisible();
  await expect(latin).toBeHidden();
  await emblem.click();
  await expect(latin).toBeVisible();
  await expect(page.getByText("Alabanza a Dios y a la Virgen Madre.")).toBeVisible();

  await page.getByRole("button", { name: "Deutsch", exact: true }).click();
  await expect(page.getByText("Lob sei Gott und der jungfräulichen Mutter.")).toBeVisible();
  await emblem.click();
  await expect(latin).toBeHidden();
});

test("the bands fade out beyond the frame, but within the window", async ({ page }) => {
  for (const width of [1920, 1280, 760]) {
    await page.setViewportSize({ width, height: 800 });
    for (const address of ["/#es/john/3", "/juan/3/"]) {
      await page.goto(address);
      await expect(page.locator(".parallel-verse-row").first()).toBeAttached();
      const band = await page.locator(".reader-nav").boundingBox();
      const title = await page.locator(".masthead").boundingBox();
      expect(band.x, `${address} at ${width}`).toBeGreaterThanOrEqual(0);
      expect(band.x + band.width, `${address} at ${width}`).toBeLessThanOrEqual(width);
      expect(band.x, `${address} at ${width}`).toBeLessThan(title.x);
    }
  }
});

test("under its gradients the page has the colour of the paper, for a fast scroll to show", async ({ page }) => {
  for (const address of ["/#es/john/3", "/juan/3/"]) {
    await page.goto(address);
    await expect(page.locator("html")).toHaveCSS("background-color", "rgb(246, 237, 214)");
  }
});
