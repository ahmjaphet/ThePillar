
console.log("Script starting...");
import * as fs from 'fs';
import * as path from 'path';

const PUBLIC_DIR = path.resolve(__dirname, 'public');

const loadJSON = (filePath: string) => {
    try {
        const fullPath = path.join(PUBLIC_DIR, filePath);
        const data = fs.readFileSync(fullPath, 'utf8');
        return JSON.parse(data);
    } catch (e) {
        console.error(`Failed to load ${filePath}`, e);
        return null;
    }
};

const testGreek = () => {
    console.log("Testing Greek Data...");
    const dict = loadJSON('dictionaries/strongs_greek.json');
    const morph = loadJSON('morphology/greek/61-Mt.json');

    if (!dict || !morph) {
        console.log("Failed to load files.");
        return;
    }

    console.log(`Dictionary entries: ${Object.keys(dict).length}`);
    console.log(`Morphology words: ${morph.length}`);

    // Build lemma map (simplified from bible.ts)
    const lemmaMap: Record<string, string> = {};
    Object.entries(dict).forEach(([key, val]: [string, any]) => {
        if (val && val.lemma) {
            lemmaMap[val.lemma] = key;
        }
    });

    // Pick a few words to test
    const testWords = morph.slice(0, 5);
    testWords.forEach((w: any) => {
        if (w.l) {
            const id = lemmaMap[w.l];
            console.log(`Word: ${w.t}, Lemma: ${w.l} -> Found ID: ${id || 'NULL'}`);
            if (id) {
                console.log(`   Def: ${dict[id].strongs_def?.substring(0, 50)}...`);
            }
        }
    });
};

testGreek();
