// Auditoría de contenido duplicado / canibalización entre páginas HTML publicadas.
// Extrae title, meta description, h1 y texto visible; compara pares por similitud
// de shingles (Jaccard) y reporta duplicados exactos y casi-duplicados.
// Uso: node scripts/audit-duplicate-content.mjs [umbral=0.8]
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const THRESHOLD = parseFloat(process.argv[2] || '0.8');
const EXCLUDE = new Set(['node_modules', '.git', 'dist', 'documentation_archive', 'docs', 'tests', '_redirects-pSEO', 'lead_automation_system']);

function walk(dir, out = []) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        if (e.isDirectory()) {
            if (EXCLUDE.has(e.name)) continue;
            walk(path.join(dir, e.name), out);
        } else if (e.name.endsWith('.html')) {
            out.push(path.join(dir, e.name));
        }
    }
    return out;
}

function strip(html) {
    return html
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<!--[\s\S]*?-->/g, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&[a-z#0-9]+;/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function firstMatch(html, re) {
    const m = html.match(re);
    return m ? m[1].replace(/\s+/g, ' ').trim() : '';
}

function shingles(text, k = 5) {
    const words = text.toLowerCase().split(' ').filter(Boolean);
    if (words.length < k) return new Set(words);
    const set = new Set();
    for (let i = 0; i <= words.length - k; i++) set.add(words.slice(i, i + k).join(' '));
    return set;
}

const jaccard = (a, b) => {
    let inter = 0;
    for (const x of a) if (b.has(x)) inter++;
    return inter / (a.size + b.size - inter);
};

const pages = walk(ROOT).map(file => {
    const html = fs.readFileSync(file, 'utf8');
    const text = strip(html);
    return {
        file: path.relative(ROOT, file),
        title: firstMatch(html, /<title[^>]*>([\s\S]*?)<\/title>/i),
        description: firstMatch(html, /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i),
        h1: firstMatch(html, /<h1[^>]*>([\s\S]*?)<\/h1>/i).replace(/<[^>]+>/g, '').trim(),
        words: text.split(' ').filter(Boolean).length,
        sh: shingles(text),
    };
});

console.log(`Páginas analizadas: ${pages.length} (umbral ${THRESHOLD})\n`);

const byTitle = new Map();
const byDesc = new Map();
for (const p of pages) {
    if (p.title) { if (!byTitle.has(p.title)) byTitle.set(p.title, []); byTitle.get(p.title).push(p.file); }
    if (p.description) { if (!byDesc.has(p.description)) byDesc.set(p.description, []); byDesc.get(p.description).push(p.file); }
}
const dupTitles = [...byTitle.entries()].filter(([, f]) => f.length > 1);
const dupDescs = [...byDesc.entries()].filter(([, f]) => f.length > 1);
console.log(`Titles duplicados: ${dupTitles.length} grupos`);
dupTitles.slice(0, 10).forEach(([t, f]) => console.log(`  "${t.slice(0, 90)}" x${f.length}`));
console.log(`\nMeta descriptions duplicadas: ${dupDescs.length} grupos`);
dupDescs.slice(0, 10).forEach(([d, f]) => console.log(`  "${d.slice(0, 90)}" x${f.length}`));

const pairs = [];
for (let i = 0; i < pages.length; i++) {
    for (let j = i + 1; j < pages.length; j++) {
        const a = pages[i], b = pages[j];
        // solo comparar si comparten prefijo de carpeta o son pSEO entre sí (evita O(n2) inútil)
        const sim = jaccard(a.sh, b.sh);
        if (sim >= THRESHOLD) pairs.push({ sim, a: a.file, b: b.file });
    }
}
pairs.sort((x, y) => y.sim - x.sim);
console.log(`\nPares casi-duplicados (>= ${THRESHOLD}): ${pairs.length}`);
pairs.slice(0, 40).forEach(p => console.log(`  ${(p.sim * 100).toFixed(1)}%  ${p.a}  <=>  ${p.b}`));

const short = pages.filter(p => p.words < 300).sort((a, b) => a.words - b.words);
console.log(`\nPáginas con poco texto (<300 palabras): ${short.length}`);
short.slice(0, 15).forEach(p => console.log(`  ${p.words} palabras - ${p.file}`));
