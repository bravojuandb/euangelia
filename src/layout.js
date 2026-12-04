// Whether the texts are set side by side or one under another.
//
// Side by side, each language needs a measure it can be read at: 14 em of
// the text (280 px at the reader's 20 px), which grows with the text size.
// Narrower than that, the texts go one under another, verse by verse, as on
// a phone; never two beside each other and a third under them.

// What the frame takes from the width, outside the columns: its padding
// and border at each side (.parallel-reader in App.css).
const FRAME = 2 * (32 + 3);

// What each column takes besides its text: the cell's padding at each
// side, the column of verse numbers and the gap after it (.parallel-cell).
const CELL = 2 * 14 + 26 + 10;

// The narrowest text a column may have, at the text size A−/A+ leave as it
// was: 14 em of the 20 px the texts are set in.
const MIN_TEXT = 14 * 20;

// `width`: the reader's width in px; `columns`: how many texts are shown;
// `scale`: the text size chosen with A−/A+ (1 as it was).
export function fitsSideBySide(width, columns, scale) {
  if (columns < 2) {
    return true;
  }
  return (width - FRAME) / columns - CELL >= MIN_TEXT * scale;
}
