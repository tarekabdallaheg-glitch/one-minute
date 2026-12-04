#!/usr/bin/env node
/* بيت عمل نسخة جديدة (build) للتطبيق.
   الاستخدام: node release.mjs
   بيعمل حاجتين: يكتب رقم النسخة الجديد في version.json، ويحطه في index.html
   (في __OM_BUILD وفي ?v= بتاع bundle.js و bundle.css).
   من غير الخطوة دي أي تعديل ممكن ياخد لحد ١٠ دقايق عشان يوصل للمستخدمين. */
import { readFileSync, writeFileSync } from 'node:fs';

const pad = (n) => String(n).padStart(2, '0');
const cairo = new Date(Date.now() + 2 * 60 * 60 * 1000); // توقيت القاهرة UTC+2
const build = `${cairo.getUTCFullYear()}${pad(cairo.getUTCMonth() + 1)}${pad(cairo.getUTCDate())}` +
  `-${pad(cairo.getUTCHours())}${pad(cairo.getUTCMinutes())}${pad(cairo.getUTCSeconds())}`;

const html = readFileSync('index.html', 'utf8');
const next = html
  .replace(/bundle\.css\?v=[^"'&\s]+/g, `bundle.css?v=${build}`)
  .replace(/bundle\.js\?v=[^"'&\s]+/g, `bundle.js?v=${build}`)
  .replace(/__OM_BUILD\s*=\s*'[^']*'/, `__OM_BUILD = '${build}'`);

if (!next.includes(build)) {
  console.error('stamp failed: index.html did not change');
  process.exit(1);
}
writeFileSync('index.html', next);
writeFileSync('version.json', `{"build": "${build}"}\n`);
console.log(build);
