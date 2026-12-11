// Assembles the public site: / -> landing page (landing/), /app/ -> the web app (dist/).
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs'

const out = 'site'
rmSync(out, { recursive: true, force: true })
mkdirSync(out)
if (!existsSync('dist/index.html')) throw new Error('Run `vite build` first')
cpSync('dist', `${out}/app`, { recursive: true })
cpSync('landing', out, { recursive: true })
for (const p of ['logo-256.png', 'favicon.png', 'icons']) cpSync(`public/${p}`, `${out}/${p}`, { recursive: true })
console.log('site/ ready: landing at /, app at /app/')
