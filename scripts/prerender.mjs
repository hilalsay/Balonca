// After `vite build` and `vite build --ssr src/prerender.ts --outDir dist-ssr`: write the landing page's HTML into
// dist/index.html (inside #app, marked data-prerendered). public/prerender-gate.js decides whether it is shown;
// App.svelte removes it once the app has painted its own page.
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = `${root}${process.argv[2] ?? 'dist'}`;

// The router reads the address when it loads; give it the front page.
globalThis.location ??= { hash: '', pathname: '/', search: '' };
globalThis.addEventListener ??= () => {};

const { renderLanding } = await import(pathToFileURL(`${root}dist-ssr/prerender.js`).href);
const body = renderLanding();
if (!body.includes('<h1')) throw new Error('prerender: landing page rendered without an <h1>');
if (/\sstyle="/.test(body)) throw new Error('prerender: inline style attributes would be blocked by the CSP');

const file = `${dist}/index.html`;
const html = readFileSync(file, 'utf8');
const marker = '<div id="app"></div>';
if (!html.includes(marker)) throw new Error('prerender: #app placeholder not found');
writeFileSync(file, html.replace(marker, `<div id="app"><div data-prerendered>${body}</div></div>`));
rmSync(`${root}dist-ssr`, { recursive: true, force: true });
console.log(`prerender: landing page written into ${file} (${body.length} chars)`);
