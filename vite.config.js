import { execSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The date of the last revision, shown at the foot of the page: the day of
// the last commit (YYYY-MM-DD), so that rebuilding the same code does not
// change it. Without git or a repository, the day of the build.
function lastRevision() {
  try {
    const date = execSync('git log -1 --format=%cs', {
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
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "style-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

const CHARSET = '<meta charset="UTF-8" />'

function addContentSecurityPolicy(html, page) {
  if (!html.includes(CHARSET)) {
    throw new Error(`${page} has no ${CHARSET} to put the Content-Security-Policy after`)
  }
  return html.replace(
    CHARSET,
    `${CHARSET}\n    <meta http-equiv="Content-Security-Policy" content="${CONTENT_SECURITY_POLICY}" />`,
  )
}

// index.html passes through Vite; 404.html is copied from public/ as it is,
// before the bundle is written, so it is changed in dist/ afterwards.
function contentSecurityPolicy() {
  let outDir = 'dist'
  return {
    name: 'euangelia-content-security-policy',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    transformIndexHtml(html) {
      return addContentSecurityPolicy(html, 'index.html')
    },
    async writeBundle() {
      const file = path.join(outDir, '404.html')
      const html = await readFile(file, 'utf8')
      await writeFile(file, addContentSecurityPolicy(html, '404.html'))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), preloadFonts(), contentSecurityPolicy()],
  define: {
    __LAST_REVISION__: JSON.stringify(lastRevision()),
  },
})
