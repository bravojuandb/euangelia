# Deployment

The site is static: `npm run build` writes everything to `dist/`. [GitHub Pages](https://docs.github.com/en/pages) serves it at [euangelia.org](https://euangelia.org), and a GitHub Actions workflow builds and publishes it. Cloudflare keeps the domain, its DNS and Email Routing, and Cloudflare Pages still builds every other branch as a preview.

The site left Cloudflare Pages because, during LaLiga matches, Spanish internet providers block the Cloudflare addresses it was served from, and the site did not open in Spain. The DNS records for the site are therefore "DNS only" (grey cloud): visitors reach GitHub's servers directly, never Cloudflare's.

## Publishing

[.github/workflows/deploy.yml](../.github/workflows/deploy.yml) runs on every push to `main`, and can also be started by hand from the Actions tab (Run workflow):

1. It installs Node.js at the version in [.node-version](../.node-version), and the dependencies with `npm ci`.
2. It runs `npm run lint` and `npm test`. If either fails, the workflow stops and nothing is published: the site stays as it was.
3. It runs `npm run build`, uploads `dist/` with `actions/upload-pages-artifact`, and publishes it with `actions/deploy-pages` to the `github-pages` environment.

One deployment runs at a time: a push that arrives during a deployment waits for it to finish.

In the repository's settings, Pages › Build and deployment › Source is set to "GitHub Actions", and Pages › Custom domain to `euangelia.org`, with "Enforce HTTPS" on. The domain is verified in the account's settings (Settings › Pages), with a `_github-pages-challenge-bravojuandb` TXT record that has to stay in the DNS.

## Checks on pull requests

[.github/workflows/ci.yml](../.github/workflows/ci.yml) runs the same checks on every pull request and on every push to a branch other than `main`: `npm ci`, `npm run lint`, `npm test` and `npm run build`, with Node.js at the version in `.node-version`. It publishes nothing. A failure shows on the pull request before it is merged, instead of stopping the deployment afterwards. A new push to the same branch cancels the run still going. A branch with an open pull request is checked twice for each push, once as a branch and once as the pull request merged into `main`.

## DNS

At Cloudflare, every record for the site is DNS only (grey cloud). A proxied record (orange cloud) would put Cloudflare's addresses back in front of the site, and GitHub could not issue its certificate.

| Type | Name | Content |
| ---- | ---- | ------- |
| A | `euangelia.org` | `185.199.108.153` |
| A | `euangelia.org` | `185.199.109.153` |
| A | `euangelia.org` | `185.199.110.153` |
| A | `euangelia.org` | `185.199.111.153` |
| AAAA | `euangelia.org` | `2606:50c0:8000::153` |
| AAAA | `euangelia.org` | `2606:50c0:8001::153` |
| AAAA | `euangelia.org` | `2606:50c0:8002::153` |
| AAAA | `euangelia.org` | `2606:50c0:8003::153` |
| CNAME | `www` | `bravojuandb.github.io` |
| TXT | `_github-pages-challenge-bravojuandb` | the value GitHub gave when the domain was verified |
| TXT | `euangelia.org` | `google-site-verification=…`, the verification of the domain in [Google Search Console](#google-search-console) |

GitHub redirects `www.euangelia.org` to `euangelia.org`. The MX and TXT records of Email Routing are Cloudflare's and stay as they are.

## Previews

The Cloudflare Pages project stays connected to this repository, with the same build (`npm run build`, output `dist`, Node.js from `.node-version`). Every branch and pull request other than `main` gets its own `pages.dev` address, which search engines do not index. These previews are the only use left for [public/_headers](../public/_headers).

## The files that shape the site

- [.env](../.env) holds `VITE_SITE_URL`, the public address, which [index.html](../index.html) uses for the absolute URLs that link previews need (`og:url`, `og:image`, the canonical link), and `VITE_GOATCOUNTER_CODE`, the name of the site at GoatCounter, `euangelia`, which turns the [analytics](#analytics) on. It holds no secret.
- [vite.config.js](../vite.config.js) sets the date of the last revision, shown in the credits (the window the seal opens, at the foot of the page), to the day of the last commit (`git log -1 --format=%cs`) when the site is built, or to the day of the build where git is not available. The page makes no request for it.
  It also adds to `index.html` a `preload` link for each face of EB Garamond that every page shows (Latin in roman, medium and italic; Greek), so the browser fetches them with the page and the text does not reflow when they arrive. A face missing from the list still loads, only later.
  And it writes the Content-Security-Policy into `index.html` and `404.html`, as a `<meta http-equiv>` tag right after the charset, because GitHub Pages cannot send headers of our own. The policy lets only the site's own files load; with a GoatCounter code, the policy of `index.html` also lets the page send its counts to `https://<code>.goatcounter.com` (see [Analytics](#analytics)). It is added only to the build: in development, Vite's scripts and styles are inline, and the policy would block them. A `<meta>` policy cannot carry `frame-ancestors`, so other sites can show the page in a frame.
- [public/CNAME](../public/CNAME) names the domain, `euangelia.org`. GitHub ignores the file when a workflow publishes the site; what counts is the custom domain in the repository's settings. The file records the domain next to the code.
- [public/_headers](../public/_headers) is read only by Cloudflare Pages, for the previews: it keeps the project's own `pages.dev` address out of search engines. Production does not read it.
- [public/404.html](../public/404.html) is served, with the status 404, for any address that is not a file of the site. The reader's addresses live after the `#`, and the pages of each Gospel and chapter are folders with an `index.html`, so neither reaches this page. On Cloudflare Pages, without this file, such addresses got `index.html` with the status 200. Once a stylesheet missing for a moment during a deployment was stored under its name as that HTML page, and the site showed without styles.
- [seo/pages.js](../seo/pages.js) writes, at the end of the build, the pages search engines read: see [Search engines](#search-engines). [public/chapter.css](../public/chapter.css) holds the few rules only those pages need; they load the reader's stylesheet first.
- [public/robots.txt](../public/robots.txt) lets every crawler in and names the sitemap.
- [public/count.js](../public/count.js) is GoatCounter's script, an unmodified copy served from the site instead of from `gc.zgo.at`. Its version and origin are in [THIRD-PARTY-NOTICES.txt](../public/THIRD-PARTY-NOTICES.txt). It is loaded only when the site has a GoatCounter code.
- `public/og.png` (1200×630, the ichthys on red) is the image shown when a link is shared, and `public/apple-touch-icon.png` (180×180) the icon on a phone's home screen.

## What GitHub Pages sends

GitHub Pages sets the headers itself, and they cannot be changed:

- `Cache-Control: max-age=600` on every file: browsers keep the built files and the texts for ten minutes, then ask again and get "not modified" back if nothing changed.
- With "Enforce HTTPS" on, a redirect (301) from `http://` to `https://`.
- No `Strict-Transport-Security`. GitHub sends it for `github.io` addresses, not for a custom domain, so a browser does not learn to ask for `euangelia.org` over HTTPS only: an address typed or linked as `http://` goes out over HTTP before it is redirected.
- No `X-Content-Type-Options`, `Referrer-Policy` or `Permissions-Policy`. Browsers already default to `strict-origin-when-cross-origin` for the referrer, and the site uses no camera, microphone, location or payments.

## Analytics

Cloudflare Web Analytics went with Cloudflare Pages. In its place the site counts its views with [GoatCounter](https://www.goatcounter.com), which sets no cookies, at `https://euangelia.goatcounter.com` since 2026-11-30: `VITE_GOATCOUNTER_CODE` in `.env` is `euangelia`. With the code empty, the page loads no counter and its Content-Security-Policy is the one above.

With a code, [src/analytics.js](../src/analytics.js) loads `/count.js` and counts a view when the page opens and each time the reader moves to another chapter, Gospel or day. The path it sends is made from the address, without the verse or the date:

| Address | Path counted |
| ------- | ------------ |
| `#john/3/16`, `#john/3` | `/john/3` |
| `#john` | `/john` |
| `#today` | `/today` |
| `#2026-11-25`, any other date | `/date` |
| none, or one the reader cannot open | `/` |

Choosing a verse in the same chapter, or going from one date to another, is not a new view. The page's title is not sent: the path stands for it. The page that sent the reader is sent with the first view only. `count.js` adds the width of the screen and the address's query string, which is empty unless a link carries one (`?utm_source=…`). GoatCounter also sees, as any server does, the browser and the network address, from which it shows the country. Nothing is counted in development (`npm run dev`), nor on the previews, nor anywhere but the address in `VITE_SITE_URL`. These paths are not addresses of the site: `/john/3` names the reader at John 3, not a page, and the pages for search engines (`/juan/3/`, `/en/john/3/`) run no script and are not counted.

To turn the analytics on, as was done on 2026-11-30:

1. Create an account at [goatcounter.com](https://www.goatcounter.com/signup). The code chosen there names the site: `euangelia` gives `https://euangelia.goatcounter.com`.
2. Set the code in [.env](../.env): `VITE_GOATCOUNTER_CODE=euangelia`. It may hold only lowercase letters, digits and hyphens; anything else stops the build.
3. Merge into `main`. The build adds `https://euangelia.goatcounter.com` to `connect-src` and `img-src` in the policy of `index.html`.
4. Open the site and check that the view shows in the GoatCounter dashboard. In the browser's developer tools, the request to `https://euangelia.goatcounter.com/count` should not be blocked, and the console should show no Content-Security-Policy error.

To leave one's own views out, open `https://euangelia.org/#toggle-goatcounter` once in each browser; the same address counts them again. To turn the analytics off, empty the code and deploy.

## Search engines

The reader names its place after the `#` (`#john/3/16`), which search engines ignore, and its text arrives by script: on its own, the site is a single page to them. So the build also writes static pages that hold the text in their HTML, from [seo/pages.js](../seo/pages.js), called by the `euangelia-search-pages` plugin in [vite.config.js](../vite.config.js):

| Address | What it holds |
| ------- | ------------- |
| `/juan/`, `/mateo/`, `/marcos/`, `/lucas/` | A Gospel's chapters, each with the opening of its first verse, in Spanish |
| `/juan/3/` … | A chapter in three columns: Torres Amat, the SBLGNT Greek and the Clementine Vulgate |
| `/en/john/`, `/en/john/3/` … | The same in English, with the Douay-Rheims |
| `/de/johannes/`, `/de/johannes/3/` … | In German, with the Allioli-Arndt (`/de/matthaeus/`, `/de/markus/`, `/de/lukas/`) |
| `/fr/jean/`, `/fr/jean/3/` … | In French, with the Crampon (`/fr/matthieu/`, `/fr/marc/`, `/fr/luc/`) |
| `/it/giovanni/`, `/it/giovanni/3/` … | In Italian, with the Martini (`/it/matteo/`, `/it/marco/`, `/it/luca/`) |
| `/pl/jan/`, `/pl/jan/3/` … | In Polish, with the Biblia Wujka (`/pl/mateusz/`, `/pl/marek/`, `/pl/lukasz/`) |

Each language has one translation in these pages, its `vernacular` in `LOCALES`; if the reader offers a language more than one, the others stay in the reader. The addresses are for good once published: a slug is never changed, and the German and Polish ones are in ASCII (`matthaeus`, not `matthäus`; `lukasz`, not `łukasz`). The addresses of each language (its prefix and its slugs) live in `PAGE_ADDRESSES` in [src/config.js](../src/config.js), shared with the reader; the rest of each language, its translation and its words, in `LOCALES` in [seo/pages.js](../seo/pages.js).

Each page has its own title and description, a canonical link, `hreflang` links to the same page in every language (English is the `x-default`), links under the site's name to the same page in all six languages, always in the same order, its own marked, breadcrumbs in JSON-LD and the credits of its three texts. The Italian and German pages also credit the digital edition they quote: Parola Viva's (CC BY 4.0) and the one the Familie der Heiligen Herzen Jesu und Mariens (FJM) made, via K-Bibel.de. They run no script: a link opens the reader at the same chapter and in the page's language (`/#de/john/3`), even if the reader last read another; the reader then drops the language from its address (`#john/3`), so that a reload or a shared link follows the translation chosen afterwards. The other way, the foot of the reader links to the page of the Gospel being read, in the language of the interface ("Índice de capítulos" → `/juan/`), so the pages are reached from the site itself and not only from the sitemap. Verses have anchors: `/juan/3/#v16`.

The build also writes `dist/sitemap.xml`, with the reader and every page. The reader's date is the day of the last commit; a page's, the last commit that changed one of its own texts (the verse list, the Greek, the Latin and the translation of its Gospel), `public/chapter.css` or `seo/pages.js`. A change to the dictionary or the Catena leaves the pages' dates as they were, since neither is in them. This needs the whole history, so `deploy.yml` checks it out with `fetch-depth: 0`: with only the last commit, git gives its date to every file.

[index.html](../index.html) carries a descriptive `<title>` and a JSON-LD `WebSite` block with the site's name and languages. A JSON-LD block is data, not a script, so the Content-Security-Policy does not stop it.

### Markdown and llms.txt

For programs and AI agents, each of those pages has a Markdown twin beside its folder, written by the same plugin:

| Page | Markdown |
| ---- | -------- |
| `/juan/`, `/en/john/`, `/pl/jan/` … | `/juan.md`, `/en/john.md`, `/pl/jan.md` …: the whole Gospel, a heading for each chapter and each verse |
| `/juan/3/`, `/en/john/3/`, `/pl/jan/3/` … | `/juan/3.md`, `/en/john/3.md`, `/pl/jan/3.md` …: the chapter, a heading for each verse |

Each verse is a heading (`## 3:16`), then one line per text, headed by its language code: `- es: …`, `- grc: …`, `- la: …`. A verse a text lacks says so in italics, in the language of the page. The texts are escaped so that their brackets are not read as links. A front matter at the head of each file gives its title, its language, the address of its page (`url`) and of the reader (`reader`), and names each text with its source, its license and what was changed in it: the SBLGNT asks for that credit (CC BY 4.0), and it travels with the text.

The HTML page names its twin with `<link rel="alternate" type="text/markdown">`. [`/llms.txt`](https://llmstxt.org) says what the site is and links to every Markdown file, grouped by language. The sitemap leaves both out: it lists only the pages.

With six languages, `dist/` holds about 66 MB: 28 MB of pages, 21 MB of Markdown (half of it the twenty-four whole Gospels), 4 MB of texts and 11.5 MB of commentary for the reader, and the built files. A visitor downloads only the page they open.

GitHub Pages serves the Markdown as `text/markdown; charset=utf-8`.

### Google Search Console

`euangelia.org` is a Domain property in [Search Console](https://search.google.com/search-console), verified on 2026-11-30 by a `google-site-verification=…` TXT record at Cloudflare. The record has to stay in the DNS: without it, Google drops the verification.

To verify it again, or in another Google account:

1. In Search Console, add a Domain property for `euangelia.org`.
2. Google sees that the DNS is at Cloudflare and offers to add the record itself. Either way leaves the same TXT record:
   - With Cloudflare: press Start verification, sign in to Cloudflare and approve the change it shows, which should be only that TXT record on `euangelia.org`. Keep the Search Console tab open until it says the property is verified. Google can make that one change only, when it is approved.
   - By hand: under "Instructions for", choose "Any DNS provider" to see the record. In the Cloudflare dashboard, open `euangelia.org` › DNS › Records › Add record, and enter: Type `TXT`, Name `@` (the domain itself), Content the whole `google-site-verification=…` value, TTL Auto. A TXT record has no proxy, so there is no cloud to set. Leave the other TXT records as they are: a domain can have several. Back in Search Console, press Verify. If it fails, the record has not spread yet: try again a few minutes later, or check it with `dig +short TXT euangelia.org`.
3. Under Sitemaps, submit `https://euangelia.org/sitemap.xml`: in a Domain property the field takes the whole address. Google also finds it through `robots.txt`, but submitting it shows how many of its pages are indexed. Just after a property is verified, the sitemap may show "Couldn't fetch" with no date under "Last read": Google has not read it yet, and the status turns to "Success" once it does. On 2026-11-30 it read 187 pages.

## Going back to Cloudflare Pages

If GitHub Pages fails, the site can go back to Cloudflare Pages in a few minutes:

1. At Cloudflare, delete the A and AAAA records of `euangelia.org` (leave the MX, TXT and `www` records).
2. In the Pages project, Custom domains › Set up a custom domain › `euangelia.org`. Cloudflare creates the proxied CNAME record to the project's `pages.dev` address.
3. In the GitHub repository, Settings › Pages › Custom domain › Remove, so that GitHub stops trying to serve the domain.

Cloudflare Pages has kept building `main` only if its production deployments are still on. Without the headers that `_headers` used to send, the site works all the same; reverting the move restores them. The site goes dark again in Spain during LaLiga matches.

## Releasing a version

Update [CHANGELOG.md](../CHANGELOG.md) and `version` in [package.json](../package.json) (the footer shows it), merge into `main`, and tag the merge commit:

```sh
git tag -a v1.0.0 -m "Euangelia 1.0.0" && git push --tags
```
