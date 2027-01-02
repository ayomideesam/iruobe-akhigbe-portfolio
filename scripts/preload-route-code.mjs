#!/usr/bin/env node
// Lets the browser fetch a page's own code at the same time as main.js.
//
// The router only asks for a page's code once main.js has downloaded and started, and that code then
// asks for the files it is built on, so a slow phone waited for three downloads in a row before it
// could paint. This writes a small script into index.html that names the files for the opened address.
// File names change with every build, so they come from the build's own stats. npm runs this as
// `postbuild`, locally and on Netlify, and it stops the deploy when it cannot find a page's code.
//
// Usage: node scripts/preload-route-code.mjs   (after `ng build`)
import { readFileSync, writeFileSync } from 'node:fs';

const DIST = 'dist/iruobe-portfolio';
const INDEX = `${DIST}/browser/index.html`;
const MARK = '<!-- route-code -->';

const fail = (why) => {
  console.error(`Route code preload failed: ${why}`);
  process.exit(1);
};

const { outputs } = JSON.parse(readFileSync(`${DIST}/browser-stats.json`, 'utf8'));
const routing = readFileSync('src/app/app-routing.module.ts', 'utf8');
const routes = [...routing.matchAll(/path: '([^'*]*)',[^{}]*(?:\{[^{}]*\}[^{}]*)?import\('\.\/([^']+)'\)/g)];
if (!routes.length) fail('no lazy routes found in app-routing.module.ts');

/** The file and everything it imports before it can run. Dynamic imports stay out: they are wanted later. */
const needs = (file, seen = new Set()) => {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const { path, kind } of outputs[file].imports) if (kind === 'import-statement' && outputs[path]) needs(path, seen);
  return seen;
};

const main = Object.keys(outputs).find((file) => outputs[file].entryPoint === 'src/main.ts');
if (!main) fail('main.ts is not in the build stats');
const first = needs(main);

const files = {};
for (const [, path, module] of routes) {
  const entry = Object.keys(outputs).find((file) => outputs[file].entryPoint === `src/app/${module}.ts`);
  if (!entry) fail(`the code for "/${path}" (${module}) is not in the build stats`);
  files[path] = [...needs(entry)].filter((file) => !first.has(file));
}

const html = readFileSync(INDEX, 'utf8');
if (html.split(MARK).length !== 2) fail(`index.html must hold ${MARK} once`);
const script =
  `<script>(function(f){(f[location.pathname.split('/')[1]]||f['']).forEach(function(h){` +
  `var l=document.createElement('link');l.rel='modulepreload';l.href='/'+h;document.head.appendChild(l)})})(${JSON.stringify(files)})</script>`;
writeFileSync(INDEX, html.replace(MARK, () => script));
console.log('Route code preload: ' + Object.entries(files).map(([path, list]) => `/${path} ${list.length}`).join(', '));
