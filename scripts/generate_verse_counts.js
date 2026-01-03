
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const kjvPath = path.join(__dirname, '../public/bibles/kjv_strongs_morph.json');
const outPath = path.join(__dirname, '../src/data/verseCounts.ts');

const normalizeBook = (name) => {
    let n = name;
    if (n === 'Revelation of John') return 'Revelation';
    // Roman numerals to numbers
    if (n.startsWith('I ')) n = n.replace('I ', '1 ');
    if (n.startsWith('II ')) n = n.replace('II ', '2 ');
    if (n.startsWith('III ')) n = n.replace('III ', '3 ');
    return n;
}

try {
    const raw = fs.readFileSync(kjvPath, 'utf8');
    const data = JSON.parse(raw);
    const counts = {};

    if (Array.isArray(data)) {
        data.forEach(v => {
            const b = normalizeBook(v.book);
            if (!counts[b]) counts[b] = {};
            if (!counts[b][v.chapter]) counts[b][v.chapter] = 0;
            if (v.verse > counts[b][v.chapter]) {
                counts[b][v.chapter] = v.verse;
            }
        });
    }

    const compact = {};
    for (const book in counts) {
        const chapters = counts[book];
        // Ensure continuous array (some chapters might be missing in data? unlikely for KJV)
        // Find max chapter
        let maxChap = 0;
        Object.keys(chapters).forEach(c => {
            if (parseInt(c) > maxChap) maxChap = parseInt(c);
        });

        const arr = new Array(maxChap).fill(0);
        for (const ch in chapters) {
            arr[parseInt(ch) - 1] = chapters[ch];
        }
        compact[book] = arr;
    }

    const content = `export const VERSE_COUNTS: Record<string, number[]> = ${JSON.stringify(compact, null, 2)};`;

    fs.writeFileSync(outPath, content);
    console.log(`Successfully wrote verse counts to ${outPath}`);

} catch (e) {
    console.error(e);
}
