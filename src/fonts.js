// How long a text waits for its letters. A reader whose connection or
// browser does not bring them reads in another typeface.
const PATIENCE = 1000;

// Resolves once EB Garamond has the letters wanted, so that what is set in
// them appears at once as it will stay. Otherwise the browser shows it in
// another typeface first, and the lines move when EB Garamond arrives.
// `wanted`: a sample of the letters for each face: { 400: "aα", "italic 400": "a" }.
export function lettersReady(wanted) {
  const loads = Object.entries(wanted).map(([face, sample]) =>
    document.fonts.load(`${face} 1em "EB Garamond"`, sample),
  );
  return Promise.race([Promise.allSettled(loads), new Promise((resolve) => setTimeout(resolve, PATIENCE))]);
}
