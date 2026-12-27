// Shared source scanning for gate tests (storage/timer, coupling
// freeze): hand-written JS under app/js, generated joins excluded,
// comments and string/template literal text blanked so mentions in
// prose or copy never count as code sites. Template ${} code is
// kept. Extracted verbatim from storage-timer-gate.test.cjs
// (2026-12-22 coupling freeze) so both gates scan identically.
const { readdirSync, statSync } = require('node:fs');
const { join } = require('node:path');

const GENERATED = new Set([
  'app/js/layout-editor.js', 'app/js/skin-loader.js',
  'app/js/view-nav.js', 'app/js/scene-sentinel.js',
  'app/js/docs-skin.js'
]);

function jsFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name).replace(/\\/g, '/');
    if (statSync(p).isDirectory()) out.push(...jsFiles(p));
    else if (name.endsWith('.js') &&
      ![...GENERATED].some((g) => p === g || p.endsWith('/' + g))) {
      out.push(p);
    }
  }
  return out;
}

function stripCommentsAndStrings(src) {
  const out = src.split('');
  const blank = (i) => { if (out[i] !== '\n') out[i] = ' '; };
  let i = 0;
  const stack = []; // {type:'template'} | {type:'expr', depth}
  while (i < src.length) {
    const c = src[i], d = src[i + 1] || '';
    const top = stack[stack.length - 1];
    if (top && top.type === 'template') {
      if (c === '\\') { blank(i); blank(i + 1); i += 2; continue; }
      if (c === '`') { blank(i); stack.pop(); i++; continue; }
      if (c === '$' && d === '{') { blank(i); blank(i + 1); stack.push({ type: 'expr', depth: 1 }); i += 2; continue; }
      blank(i); i++; continue;
    }
    if (c === '/' && d === '/') {
      while (i < src.length && src[i] !== '\n') blank(i++);
      continue;
    }
    if (c === '/' && d === '*') {
      blank(i); blank(i + 1); i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) blank(i++);
      if (i < src.length) { blank(i); blank(i + 1); i += 2; }
      continue;
    }
    if (c === '"' || c === "'") {
      blank(i++);
      while (i < src.length && src[i] !== c && src[i] !== '\n') {
        if (src[i] === '\\') { blank(i); if (i + 1 < src.length) blank(i + 1); i += 2; }
        else blank(i++);
      }
      if (i < src.length && src[i] === c) blank(i++);
      continue;
    }
    if (c === '`') { blank(i); stack.push({ type: 'template' }); i++; continue; }
    if (top && top.type === 'expr') {
      if (c === '{') top.depth++;
      else if (c === '}' && --top.depth === 0) { blank(i); stack.pop(); i++; continue; }
    }
    i++;
  }
  return out.join('');
}

module.exports = { GENERATED, jsFiles, stripCommentsAndStrings };
