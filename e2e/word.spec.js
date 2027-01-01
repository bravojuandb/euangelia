import { expect, test } from "@playwright/test";

const word = (page, chapter, verse, number) =>
  page.locator(`#verse-${chapter}-${verse} [data-word="${number}"]`);
// The middle of a word, in a verse still set as plain text.
const pointOf = (page, chapter, verse, text) =>
  page.locator(`#verse-${chapter}-${verse} .greek-text`).evaluate((element, text) => {
    element.scrollIntoView({ block: "center", behavior: "instant" });
    const range = document.createRange();
    const start = element.firstChild.data.indexOf(text);
    range.setStart(element.firstChild, start);
    range.setEnd(element.firstChild, start + text.length);
    const box = range.getBoundingClientRect();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  }, text);
const card = (page) => page.getByRole("dialog");

test("a Greek word opens its card, and the rest of the verse still marks it", async ({ page }) => {
  await page.goto("/#es/john/1/14");
  await expect(page.locator("#verse-1-14.is-target")).toBeInViewport();
  await word(page, 1, 14, 2).click();
  await expect(card(page)).toContainText("λόγος · Jn 1, 14");
  await expect(card(page)).toContainText("sustantivo · nominativo singular masculino");
  await expect(card(page)).toContainText("Verbo, Palabra");
  // Whose the dictionary is, and that it was changed, said once.
  await expect(card(page).getByText(/Euangelia/)).toHaveText(
    "Diccionario: UBS, adaptado por Euangelia, CC BY-SA 4.0 · Análisis: MACULA Greek, CC BY 4.0",
  );
  // The verse stays marked: the click was for the word.
  await expect(page.locator("#verse-1-14.is-target")).toBeVisible();

  // The other senses are folded.
  await expect(card(page).locator(".word-senses")).toBeHidden();
  await card(page).getByText(/^Otros sentidos en los Evangelios \(\d+\)$/).click();
  await expect(card(page).locator(".word-senses")).toBeVisible();

  // Another word takes its place; the same one closes it.
  await word(page, 1, 14, 3).click();
  await expect(card(page)).toHaveCount(1);
  await expect(card(page)).toContainText("σάρξ");
  await word(page, 1, 14, 3).click();
  await expect(card(page)).toHaveCount(0);

  // A click away closes the card, and does nothing else.
  await word(page, 1, 14, 0).click();
  await page.locator("#verse-1-13 .latin-text").click();
  await expect(card(page)).toHaveCount(0);
  await expect(page.locator("#verse-1-14.is-target")).toBeVisible();
  await page.locator("#verse-1-13 .latin-text").click();
  await expect(page.locator("#verse-1-13.is-target")).toBeVisible();
});

test("the card says when a word has its sense within an expression", async ({ page }) => {
  await page.goto("/#es/matthew/1/18");
  const label = card(page).locator(".word-label").first();
  const womb = page.locator("#verse-1-18 .word", { hasText: "γαστρὶ" });
  await word(page, 1, 18, 0).click();
  await expect(label).toHaveText("Aquí");
  await page.keyboard.press("Escape");
  await womb.click();
  await expect(label).toHaveText("Aquí, en una expresión");
  await expect(card(page)).toContainText("vientre, seno (tener en el vientre = estar encinta)");
  await expect(card(page)).not.toContainText("idiomática");

  // Where the translation lacks the phrase, the definition opens with it.
  await page.goto("/#en/john/10/24");
  await page.locator("#verse-10-24 .word", { hasText: "αἴρεις" }).click();
  await expect(label).toHaveText("Here, in an expression");
  await expect(card(page)).toContainText("Literally, “to lift up the soul of someone”: to keep someone in suspense");
});

test("the card says where other manuscripts have another word, as the Latin does", async ({ page }) => {
  const note = card(page).locator(".word-variant");
  await page.goto("/#es/mark/1/41");
  await word(page, 1, 41, 0).click();
  await expect(card(page)).toContainText("καί");
  await expect(note).toHaveCount(0);
  await page.keyboard.press("Escape");
  await word(page, 1, 41, 1).click();
  await expect(note).toHaveText("Otros manuscritos dicen σπλαγχνισθείς, «compadecido», como la Vulgata.");

  // In the reader's language, where the dictionary is in English too.
  await page.goto("/#de/john/1/34");
  await word(page, 1, 34, 8).click();
  await expect(note).toHaveText("Andere Handschriften haben υἱός, „Sohn“, wie die Vulgata.");

  // "Jesus Barabbas": only the first of the two is not in the others.
  await page.goto("/#es/matthew/27/17");
  await word(page, 27, 17, 11).click();
  await expect(note).toHaveText("Falta en otros manuscritos y en la Vulgata.");
  await page.keyboard.press("Escape");
  await word(page, 27, 17, 15).click();
  await expect(card(page)).toContainText("Ἰησοῦς");
  await expect(note).toHaveCount(0);
});

test("each of the other senses has a verse of the Gospels, and its link opens it in a new tab", async ({ page }) => {
  await page.goto("/#es/john/2/4");
  await word(page, 2, 4, 9).click();
  await expect(card(page)).toContainText("γυνή");
  await card(page).getByText("Otros sentidos en los Evangelios (3)").click();
  const senses = card(page).locator(".word-senses li");
  await expect(senses).toHaveCount(3);
  await expect(senses.locator(".word-example")).toHaveCount(3);
  // "To touch a woman" is only in the First Epistle to the Corinthians.
  await expect(card(page)).not.toContainText("tocar mujer");
  await expect(senses.first()).toContainText("esposa · Mt 1, 20");

  // The verse opens in a new tab, in the same language, and the card stays.
  const opened = page.waitForEvent("popup");
  await senses.first().getByRole("link", { name: "Mt 1, 20" }).click();
  const tab = await opened;
  await expect(tab.locator("#verse-1-20.is-target")).toBeInViewport();
  await expect(tab.locator("#verse-1-20 .greek-text")).toContainText("Μαρίαν τὴν γυναῖκά σου");
  await expect(tab.locator("html")).toHaveAttribute("lang", "es");
  await expect(tab.getByRole("dialog")).toHaveCount(0);
  await tab.close();
  await expect(page).toHaveURL(/#john\/2\/4$/);
  await expect(senses.first()).toBeVisible();
  await expect(page.locator("#verse-2-4.is-target")).toBeInViewport();

  // Another address in this tab closes the card.
  await page.goto("/#matthew/1/20");
  await expect(page.locator("#verse-1-20.is-target")).toBeInViewport();
  await expect(card(page)).toHaveCount(0);
  await page.goBack();
  await expect(page.locator("#verse-2-4.is-target")).toBeInViewport();
});

test("a verse is plain text until it is visited, and its first click opens the right word", async ({ page }) => {
  await page.goto("/#es/john/1/14");
  await expect(page.locator("#verse-1-14.is-target")).toBeInViewport();
  // Only the verse the Tab key goes to is set in words.
  await expect(page.locator(".parallel-verse-row:has(.word)")).toHaveCount(1);

  // With the mouse.
  const grace = await pointOf(page, 1, 16, "πληρώματος");
  await page.mouse.click(grace.x, grace.y);
  await expect(card(page)).toContainText("πλήρωμα");
  await page.keyboard.press("Escape");

  // A click that no pointer announces, as a screen reader's.
  const law = await pointOf(page, 1, 17, "νόμος");
  await page.locator("#verse-1-17 .greek-text").dispatchEvent("click", { clientX: law.x, clientY: law.y });
  await expect(card(page)).toContainText("νόμος · Jn 1, 17");

  // From one card to a word of a verse not yet visited, over it.
  const cried = await pointOf(page, 1, 15, "κέκραγεν");
  await page.mouse.click(cried.x, cried.y);
  await expect(card(page)).toHaveCount(1);
  await expect(card(page)).toContainText("κέκραγεν · Jn 1, 15");
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 700 } });

  test("the first tap on a verse opens the word under it", async ({ page }) => {
    await page.goto("/#es/john/1/14");
    await expect(page.locator("#verse-1-14.is-target")).toBeInViewport();
    const grace = await pointOf(page, 1, 16, "πληρώματος");
    await page.touchscreen.tap(grace.x, grace.y);
    await expect(card(page)).toContainText("πλήρωμα");
  });
});

test("the keyboard walks the Greek text and opens the cards", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("euangelia:settings", JSON.stringify({ welcomed: true, columns: ["greek"] }));
  });
  await page.goto("/#john/3/16");
  await expect(page.locator("#verse-3-16.is-target")).toBeInViewport();
  // One stop of the Tab key in the whole text, at the verse marked.
  await expect(page.locator('.word[tabindex="0"]')).toHaveCount(1);
  await word(page, 3, 16, 0).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("#verse-3-15 .word").last()).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(word(page, 3, 16, 2)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(card(page)).toContainText("ἀγαπάω");
  await expect(card(page)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(card(page).getByRole("button", { name: "Close the card" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(card(page)).toHaveCount(0);
  await expect(word(page, 3, 16, 2)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(word(page, 3, 17, 2)).toBeFocused();
  await expect(page.locator('.word[tabindex="0"]')).toHaveCount(1);
});

test("Escape closes the card before the commentary under it", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("euangelia:settings", JSON.stringify({ welcomed: true, catena: true }));
  });
  await page.goto("/#es/john/1/1");
  await page.locator("#verse-1-1 .note-marker").click();
  await expect(page.locator(".commentary")).toBeVisible();
  await word(page, 1, 1, 4).click();
  await expect(card(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(card(page)).toHaveCount(0);
  await expect(page.locator(".commentary")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".commentary")).toHaveCount(0);
});

test("a language without a dictionary reads the English one, and says so", async ({ page }) => {
  await page.goto("/#it/luke/1/28");
  await word(page, 1, 28, 6).click();
  await expect(card(page)).toContainText("verbo · participio perfetto passivo, vocativo singolare femminile");
  await expect(card(page)).toContainText("to grace, to fill with grace, to favor");
  await expect(card(page)).toContainText("Il dizionario è in inglese.");
});

test("on a phone the card rises from the foot and leaves the word in sight", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto("/#es/matthew/6/13");
  await expect(page.locator("#verse-6-13.is-target")).toBeInViewport();
  const evil = word(page, 6, 13, 11);
  await evil.scrollIntoViewIfNeeded();
  await evil.click();
  await expect(card(page)).toContainText("Aquí puede tener más de un sentido");
  await expect(card(page)).toContainText("genitivo singular masculino o neutro");
  const box = await card(page).boundingBox();
  expect(box.x).toBe(0);
  expect(box.y + box.height).toBeCloseTo(700, 0);
  const shown = await evil.boundingBox();
  expect(shown.y + shown.height).toBeLessThanOrEqual(box.y);

  // The card grows with its other senses, at the very end of the text too.
  await page.goto("/#es/john/21/25");
  await expect(page.locator("#verse-21-25.is-target")).toBeInViewport();
  const also = word(page, 21, 25, 2);
  await also.scrollIntoViewIfNeeded();
  await also.click();
  await card(page).getByText(/^Otros sentidos/).click();
  await expect(card(page).locator(".word-senses")).toBeVisible();
  await expect
    .poll(async () => {
      const [text, sheet] = [await also.boundingBox(), await card(page).boundingBox()];
      return sheet.y - text.y - text.height;
    })
    .toBeGreaterThanOrEqual(0);
});

test("a word that could not be loaded can be asked for again", async ({ page }) => {
  await page.route("**/data/lexicon/es.json", (route) => route.abort());
  await page.goto("/#es/mark/1/1");
  await word(page, 1, 1, 0).click();
  await expect(card(page)).toContainText("No se pudo cargar la palabra");
  await page.unroute("**/data/lexicon/es.json");
  await page.keyboard.press("Escape");
  await word(page, 1, 1, 0).click();
  await expect(card(page)).toContainText("ἀρχή");
});
