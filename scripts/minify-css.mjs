// Minifica styles.css -> styles.min.css usando postcss + cssnano.
// Uso: node scripts/minify-css.mjs [salida]
// Por defecto escribe en styles.min.css (sobrescribe).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import postcss from 'postcss';
import cssnano from 'cssnano';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const input = path.join(ROOT, 'styles.css');
const output = process.argv[2] ? path.resolve(process.argv[2]) : path.join(ROOT, 'styles.min.css');

const css = fs.readFileSync(input, 'utf8');
const result = await postcss([cssnano({ preset: 'default' })]).process(css, { from: input, to: output });
fs.writeFileSync(output, result.css);
console.log(`OK: ${input} -> ${output} (${(result.css.length / 1024).toFixed(1)} KB)`);
