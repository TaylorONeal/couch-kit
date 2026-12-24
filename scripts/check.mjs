// Privacy and style checks. Runs on every pull request and before you push:
//   node scripts/check.mjs
// Exit code 1 means something must be fixed first.
//
// It looks at every file git tracks (or would track) and fails on:
//   - em and en dashes in text
//   - common secret patterns (API keys, tokens, private keys)
//   - calendar feed addresses (Google, iCloud, Outlook, any webcal link)
//   - email addresses that are not example.com or example.org
//   - your own words from a git-ignored private-terms.txt
//   - metadata inside PNG and JPEG images
//   - JSON that does not parse
//   - relative links in Markdown that point at a missing file

import { execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, extname } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const self = 'scripts/check.mjs';
const problems = [];
const fail = (file, msg) => problems.push(`${file}: ${msg}`);

const files = execSync('git ls-files --cached --others --exclude-standard', { cwd: root, encoding: 'utf8' })
  .split('\n').filter(Boolean).filter((f) => existsSync(join(root, f)));

const TEXT = new Set(['.md', '.js', '.mjs', '.json', '.html', '.css', '.yml', '.yaml', '.txt', '.py', '.toml', '.cff', '.svg', '.example', '']);
const DASHES = /[\u2013\u2014]/;

const SECRETS = [
  ['Stripe key', /\b[sr]k_(live|test)_[0-9a-zA-Z]{10,}/],
  ['GitHub token', /\b(ghp|gho|ghu|ghs|ghr)_[0-9A-Za-z]{30,}|github_pat_[0-9A-Za-z_]{30,}/],
  ['AWS key', /\bAKIA[0-9A-Z]{16}\b/],
  ['Slack token', /\bxox[abprs]-[0-9A-Za-z-]{10,}/],
  ['Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['JWT', /\beyJ[0-9A-Za-z_-]{10,}\.eyJ[0-9A-Za-z_-]{10,}\.[0-9A-Za-z_-]{10,}/],
  ['Cloudflare token', /\bCF_API_TOKEN\s*[:=]\s*['"]?[0-9A-Za-z_-]{30,}/],
];
const CALENDARS = [
  ['Google Calendar feed', /calendar\.google\.com\/calendar\/ical\/[^\s)'"]+/i],
  ['iCloud calendar feed', /caldav\.icloud\.com\/published\/[^\s)'"]+/i],
  ['Outlook calendar feed', /outlook\.(office365|live)\.com\/owa\/calendar\/[^\s)'"]+/i],
  ['webcal link', /webcal:\/\/[a-z0-9.-]+\.[a-z]{2,}\/[^\s)'"]+/i],
  ['.ics feed link', /https?:\/\/[^\s)'"]+\.ics\b/i],
];
const EMAIL = /\b[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+\.)+[A-Za-z]{2,}\b/g;
const OK_EMAIL = /@(example\.(com|org|net)|users\.noreply\.github\.com)$/i;

const privateTerms = existsSync(join(root, 'private-terms.txt'))
  ? readFileSync(join(root, 'private-terms.txt'), 'utf8').split('\n').map((s) => s.trim()).filter((s) => s && !s.startsWith('#'))
  : [];

function pngMetadata(buf) {
  const found = [];
  let i = 8;
  while (i + 8 <= buf.length) {
    const len = buf.readUInt32BE(i);
    const type = buf.toString('latin1', i + 4, i + 8);
    if (['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME'].includes(type)) found.push(type);
    if (type === 'IEND') break;
    i += 12 + len;
  }
  return found;
}

function jpegHasExif(buf) {
  for (let i = 2; i + 4 < buf.length && buf[i] === 0xff; ) {
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker === 0xe1) return true;
    if (marker === 0xda) break;
    i += 2 + len;
  }
  return false;
}

for (const file of files) {
  const path = join(root, file);
  const ext = extname(file).toLowerCase();
  if (ext === '.png') {
    const meta = pngMetadata(readFileSync(path));
    if (meta.length) fail(file, `image metadata (${meta.join(', ')}). Run python3 scripts/shrink-images.py`);
    continue;
  }
  if (ext === '.jpg' || ext === '.jpeg') {
    if (jpegHasExif(readFileSync(path))) fail(file, 'EXIF metadata in image');
    continue;
  }
  if (!TEXT.has(ext)) continue;
  const text = readFileSync(path, 'utf8');
  const lines = text.split('\n');

  lines.forEach((line, n) => {
    if (DASHES.test(line)) fail(`${file}:${n + 1}`, 'em or en dash. Use a period, comma or colon');
  });

  if (file !== self) {
    for (const [name, re] of [...SECRETS, ...CALENDARS]) {
      lines.forEach((line, n) => { if (re.test(line)) fail(`${file}:${n + 1}`, `looks like a ${name}`); });
    }
    lines.forEach((line, n) => {
      for (const m of line.match(EMAIL) || []) {
        if (!OK_EMAIL.test(m)) fail(`${file}:${n + 1}`, `email address ${m}. Use name@example.com`);
      }
      for (const term of privateTerms) {
        if (line.toLowerCase().includes(term.toLowerCase())) fail(`${file}:${n + 1}`, 'contains a word from private-terms.txt');
      }
    });
  }

  if (ext === '.json') {
    try { JSON.parse(text); } catch (e) { fail(file, `JSON does not parse: ${e.message}`); }
  }

  if (ext === '.md') {
    for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = m[1];
      if (/^(https?:|mailto:|#)/.test(target)) continue;
      const clean = decodeURIComponent(target.split('#')[0]);
      if (clean && !existsSync(join(root, dirname(file), clean))) fail(file, `broken link to ${target}`);
    }
  }
}

if (problems.length) {
  console.error(`${problems.length} problem(s):\n` + problems.map((p) => `  ${p}`).join('\n'));
  process.exit(1);
}
console.log(`check: ${files.length} files clean${privateTerms.length ? `, ${privateTerms.length} private terms checked` : ''}`);
