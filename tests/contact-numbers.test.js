// Test anti-regresión: el único número de contacto autorizado del sitio es 3174426044.
// Escanea la superficie publicada (html, js, json, xml, txt, webmanifest) y falla si
// aparece cualquier otro número en enlaces de WhatsApp, tel: o campos +57.
// Excluye: node_modules, .git, dist (build), documentation_archive (docs internos),
// docs (documentos Office) y esta misma carpeta de tests.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const AUTHORIZED = '3174426044';

const EXCLUDE_DIRS = new Set(['node_modules', '.git', 'dist', 'documentation_archive', 'docs', 'tests']);
const EXTENSIONS = new Set(['.html', '.htm', '.js', '.mjs', '.json', '.xml', '.txt', '.webmanifest', '.jsonld']);

function collectFiles(dir, out = []) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
            if (EXCLUDE_DIRS.has(entry.name)) continue;
            collectFiles(path.join(dir, entry.name), out);
        } else if (EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
            out.push(path.join(dir, entry.name));
        }
    }
    return out;
}

function normalize(digits) {
    let d = String(digits).replace(/\D/g, '');
    if (d.startsWith('57') && d.length > 10) d = d.slice(2);
    return d;
}

const files = collectFiles(ROOT);

describe('Números de contacto autorizados', () => {

    test('todos los enlaces de WhatsApp usan 3174426044', () => {
        const offenders = [];
        for (const file of files) {
            const content = fs.readFileSync(file, 'utf8');
            const re = /(?:wa\.me\/|api\.whatsapp\.com\/send\?phone=|whatsapp:\/\/send\?phone=)\+?(\d+)/g;
            let m;
            while ((m = re.exec(content)) !== null) {
                if (normalize(m[1]) !== AUTHORIZED) {
                    offenders.push(`${path.relative(ROOT, file)} -> ${m[0]}`);
                }
            }
        }
        expect(offenders).toEqual([]);
    });

    test('todos los enlaces tel: usan 3174426044', () => {
        const offenders = [];
        for (const file of files) {
            const content = fs.readFileSync(file, 'utf8');
            const re = /href="tel:([^"]+)"/g;
            let m;
            while ((m = re.exec(content)) !== null) {
                if (normalize(m[1]) !== AUTHORIZED) {
                    offenders.push(`${path.relative(ROOT, file)} -> ${m[0]}`);
                }
            }
        }
        expect(offenders).toEqual([]);
    });

    test('todos los números +57 publicados son 3174426044', () => {
        const offenders = [];
        for (const file of files) {
            const content = fs.readFileSync(file, 'utf8');
            const re = /\+57[\s\-]?\d[\d\s\-]{6,12}\d/g;
            let m;
            while ((m = re.exec(content)) !== null) {
                if (normalize(m[0]) !== AUTHORIZED) {
                    offenders.push(`${path.relative(ROOT, file)} -> ${m[0].trim()}`);
                }
            }
        }
        expect(offenders).toEqual([]);
    });
});
