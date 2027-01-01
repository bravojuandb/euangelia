import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { llmsTxt, siteIndex, sitePages, sitemap } from './seo/pages.js'

// The date of the last revision, shown at the foot of the page: the day of
// the last commit (YYYY-MM-DD), so that rebuilding the same code does not
// change it. With `paths`, the last commit that changed one of them. Without
// git or a repository, the day of the build.
function lastRevision(...paths) {
  const only = paths.length ? ` -- ${paths.join(' ')}` : ''
  try {
    const date = execSync(`git log -1 --format=%cs${only}`, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return date
    }
  } catch {
    // No git here: fall through to the day of the build.
  }
  return new Date().toISOString().slice(0, 10)
}

// The faces of EB Garamond that every page shows (the Latin alphabet in
// roman, medium and italic, and polytonic Greek), asked for together with
// the page. Otherwise the browser finds them only once the script has drawn
// the text: it shows a fallback font first, and the lines move when EB
// Garamond arrives. Their names carry a hash, so they are read from the build.
const PRELOADED_FONTS =
  /\/eb-garamond-(latin-400-normal|latin-500-normal|latin-400-italic|greek-400-normal|greek-ext-400-normal)-[\w-]+\.woff2$/

function preloadFonts() {
  let base = '/'
  return {
    name: 'euangelia-preload-fonts',
    apply: 'build',
    configResolved(config) {
      base = config.base
    },
    transformIndexHtml(html, context) {
      return Object.keys(context.bundle ?? {})
        .filter((file) => PRELOADED_FONTS.test(`/${file}`))
        .sort()
        .map((file) => ({
          tag: 'link',
          attrs: { rel: 'preload', href: `${base}${file}`, as: 'font', type: 'font/woff2', crossorigin: '' },
          injectTo: 'head',
        }))
    },
  }
}

// The Content-Security-Policy: only the site's own files load. GitHub Pages
// cannot send response headers, so the built pages carry it in a <meta> tag
// instead, right after the charset and before anything it governs. A <meta>
// policy cannot hold frame-ancestors, so it is left out. Scripts and requests
// fall back to default-src. It is added only to the build: in development,
// Vite's own scripts and styles are inline and would be blocked.
//
// With a GoatCounter code (VITE_GOATCOUNTER_CODE in .env), index.html may
// also send its counts to that site's address, by request or as an image;
// count.js itself is one of the site's files. Without a code, and on every
// other page, the policy stays as it is.
function policy(goatCounterCode = '') {
  const counter = goatCounterCode ? ` https://${goatCounterCode}.goatcounter.com` : ''
  return [
    "default-src 'self'",
    ...(counter ? [`connect-src 'self'${counter}`] : []),
    `img-src 'self' data:${counter}`,
    "font-src 'self' data:",
    "style-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
}

// A GoatCounter code names a site, as in https://<code>.goatcounter.com; it
// goes into the policy as it is, so anything else stops the build.
function goatCounterCode(env) {
  const code = env.VITE_GOATCOUNTER_CODE ?? ''
  if (code && !/^[a-z0-9-]+$/.test(code)) {
    throw new Error(`VITE_GOATCOUNTER_CODE is not a GoatCounter code: ${code}`)
  }
  return code
}

const CHARSET = '<meta charset="UTF-8" />'

function addContentSecurityPolicy(html, page, content = policy()) {
  if (!html.includes(CHARSET)) {
    throw new Error(`${page} has no ${CHARSET} to put the Content-Security-Policy after`)
  }
  return html.replace(
    CHARSET,
    `${CHARSET}\n    <meta http-equiv="Content-Security-Policy" content="${content}" />`,
  )
}

// index.html passes through Vite; 404.html is copied from public/ as it is,
// before the bundle is written, so it is changed in dist/ afterwards.
function contentSecurityPolicy() {
  let outDir = 'dist'
  let indexPolicy = policy()
  return {
    name: 'euangelia-content-security-policy',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
      indexPolicy = policy(goatCounterCode(config.env))
    },
    transformIndexHtml(html) {
      return addContentSecurityPolicy(html, 'index.html', indexPolicy)
    },
    async writeBundle() {
      const file = path.join(outDir, '404.html')
      const html = await readFile(file, 'utf8')
      await writeFile(file, addContentSecurityPolicy(html, '404.html'))
    },
  }
}

// The links to the page of each Gospel in every language (siteIndex in
// seo/pages.js), in place of the comment that marks their place in
// index.html, under #root: the home page's own HTML links to the pages, for
// search engines and for readers without script.
const SITE_INDEX = '<!-- site-index -->'

function siteIndexLinks() {
  return {
    name: 'euangelia-site-index',
    transformIndexHtml(html) {
      if (!html.includes(SITE_INDEX)) {
        throw new Error(`index.html has no ${SITE_INDEX} to put the links to the Gospels in`)
      }
      return html.replace(SITE_INDEX, siteIndex())
    },
  }
}

// Reads a text of a Gospel from public/data/, for the pages below.
function textReader(publicDir) {
  return (gospel, name) => JSON.parse(readFileSync(path.join(publicDir, 'data', gospel, `${name}.json`), 'utf8'))
}

// The date of a page for the sitemap: the last commit that changed one of its
// texts (`sources`, in public/data/), the style of the pages or the code that
// writes them. The dictionary and the Catena are not in the pages, so they do
// not count. The chapters of a Gospel in one language share their texts, so
// git is asked once for them all.
function pageRevisions() {
  const dates = new Map()
  return ({ sources }) => {
    const files = sources.map((file) => `public/data/${file}`)
    const key = files.join(' ')
    if (!dates.has(key)) {
      dates.set(key, lastRevision(...files, 'public/chapter.css', 'seo/pages.js'))
    }
    return dates.get(key)
  }
}

// The pages search engines read (see seo/pages.js): one for each Gospel and
// each chapter, in each language of seo/pages.js, written to dist/ after the bundle
// so that they can name its stylesheet and fonts, and the sitemap that lists
// them with the reader. A page's date in the sitemap is the last commit that
// changed its own texts or how the pages are written (pageRevisions); the
// reader's, the last commit. Beside each page, its Markdown twin, and
// /llms.txt, which lists those. The sitemap leaves them out: search engines
// are given the pages.
function searchPages() {
  let config
  return {
    name: 'euangelia-search-pages',
    apply: 'build',
    configResolved(resolved) {
      config = resolved
    },
    async writeBundle(_options, bundle) {
      const url = config.env.VITE_SITE_URL
      if (!url) {
        throw new Error('VITE_SITE_URL is not set: the search pages need the public address')
      }
      const files = Object.keys(bundle).sort()
      const site = {
        url,
        stylesheets: files.filter((file) => file.endsWith('.css')).map((file) => `${config.base}${file}`),
        fonts: files.filter((file) => PRELOADED_FONTS.test(`/${file}`)).map((file) => `${config.base}${file}`),
      }
      const outDir = path.resolve(config.root, config.build.outDir)

      const pages = sitePages(site, textReader(config.publicDir))
      for (const page of pages) {
        const dir = path.join(outDir, page.path)
        await mkdir(dir, { recursive: true })
        await writeFile(path.join(dir, 'index.html'), addContentSecurityPolicy(page.html, page.path))
        await writeFile(path.join(outDir, page.markdownPath), page.markdown)
      }
      await writeFile(path.join(outDir, 'llms.txt'), llmsTxt(url, pages))

      const pageRevision = pageRevisions()
      const entries = [
        { path: '/', lastmod: lastRevision() },
        ...pages.map((page) => ({ path: page.path, lastmod: pageRevision(page) })),
      ]
      await writeFile(path.join(outDir, 'sitemap.xml'), sitemap(url, entries))
    },
  }
}

// In development the same pages, written as they are asked for. Otherwise
// Vite answers their addresses with the reader, and the links to them seem
// broken until the site is built.
function searchPagesInDevelopment() {
  return {
    name: 'euangelia-search-pages-in-development',
    apply: 'serve',
    configureServer({ config, middlewares }) {
      const fonts = '/node_modules/@fontsource/eb-garamond'
      const site = {
        url: config.env.VITE_SITE_URL,
        stylesheets: [
          ...['400', '500', '400-italic'].map((face) => `${fonts}/${face}.css`),
          '/src/index.css',
          '/src/App.css',
        ],
        fonts: [],
      }
      middlewares.use((request, response, next) => {
        const { pathname } = new URL(request.url, 'http://localhost')
        const page =
          pathname !== '/' && pathname.endsWith('/')
            ? sitePages(site, textReader(config.publicDir)).find(({ path }) => path === pathname)
            : undefined
        if (!page) {
          next()
          return
        }
        response.setHeader('Content-Type', 'text/html; charset=utf-8')
        response.end(page.html)
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), siteIndexLinks(), preloadFonts(), contentSecurityPolicy(), searchPages(), searchPagesInDevelopment()],
  define: {
    __LAST_REVISION__: JSON.stringify(lastRevision()),
  },
})
