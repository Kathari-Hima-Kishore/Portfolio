/**
 * Pre-compresses the Spline scene so a cold visit downloads ~40% of the bytes.
 *
 * The scene is a static asset served straight from `public/`, and Vercel does
 * not compress `application/octet-stream` — so every first visit transferred
 * the full 4.8 MB. We gzip it ahead of time and the app fetches the `.gz`,
 * inflating it in the browser with `DecompressionStream`.
 *
 * Nothing here changes how the scene is served to the runtime: the app still
 * hands the inflated bytes to Spline as a blob, so a failed or missing `.gz`
 * simply falls back to the original file.
 *
 * Runs automatically via the `predev` / `prebuild` npm scripts. Regenerates
 * only when the source scene is newer than the artifact.
 */
const fs = require('fs')
const path = require('path')
const zlib = require('zlib')

const src = path.join(__dirname, '..', 'public', 'mething_copy.spline')
const dst = `${src}.gz`

if (!fs.existsSync(src)) {
  console.warn('[scene] source scene missing, skipping compression')
  process.exit(0)
}

const srcStat = fs.statSync(src)
if (fs.existsSync(dst) && fs.statSync(dst).mtimeMs >= srcStat.mtimeMs) {
  process.exit(0) // already current
}

const gz = zlib.gzipSync(fs.readFileSync(src), { level: zlib.constants.Z_BEST_COMPRESSION })
fs.writeFileSync(dst, gz)

const mb = (n) => (n / 1048576).toFixed(2) + ' MB'
console.log(`[scene] compressed ${mb(srcStat.size)} -> ${mb(gz.length)}`)
