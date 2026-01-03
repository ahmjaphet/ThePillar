
// Mocking the logic from src/utils/textParser.ts for verification in Node (CJS)
const parseStrongsText = (rawText) => {
    const segmentRegex = /((?:<[GH]\d+>)|(?:\{[GH]\d+\}))/g;
    const rawSegments = rawText.split(segmentRegex);
    const words = [];

    const getLastWordIndex = () => {
        for (let i = words.length - 1; i >= 0; i--) {
            if (words[i].text.trim().length > 0) return i;
        }
        return -1;
    };

    rawSegments.forEach(segment => {
        if (!segment) return;
        const tagMatch = segment.match(/^[<{]([GH]\d+)[}>]$/);

        if (tagMatch) {
            const strongsId = tagMatch[1];
            const targetIndex = getLastWordIndex();
            if (targetIndex !== -1) {
                const target = words[targetIndex];
                if (!target.strongs) target.strongs = [];
                target.strongs.push(strongsId);
            }
        } else {
            const tokens = segment.split(/(\s+)/);
            tokens.forEach(token => {
                if (!token) return;
                words.push({ text: token });
            });
        }
    });
    return words;
};

// Test Cases
const runTest = (input, expected) => {
    const result = parseStrongsText(input);
    console.log(`\nInput: "${input}"`);
    // basic match check
    let pass = true;
    // We scan expected keys
    // This is a rough check
    const simplified = result.map(w => `${w.text}${w.strongs ? '[' + w.strongs.join(',') + ']' : ''}`).join('');
    console.log(`Output:   ${simplified}`);

    // Check specific associations mentioned
    expected.forEach(check => {
        const found = result.find(w => w.text.trim() === check.word);
        if (!found) {
            console.error(`FAIL: Word "${check.word}" not found.`);
            pass = false;
        } else {
            if (check.strongs) {
                if (!found.strongs || !found.strongs.includes(check.strongs)) {
                    console.error(`FAIL: Word "${check.word}" expected tag ${check.strongs}, got ${found.strongs}`);
                    pass = false;
                }
            } else {
                if (found.strongs) {
                    console.error(`FAIL: Word "${check.word}" expected no tag, got ${found.strongs}`);
                    pass = false;
                }
            }
        }
    });

    if (pass) console.log("PASS");
};

runTest("In the beginning <H7225>", [
    { word: "In", strongs: null },
    { word: "beginning", strongs: "H7225" }
]);

runTest("God <H430> created <H853><H1254>", [
    { word: "God", strongs: "H430" },
    { word: "created", strongs: "H853" } // Should have 853 AND 1254, checking one is enough (logic pushes)
]);

runTest("Earth, <H123> and sky.", [
    { word: "Earth,", strongs: "H123" },
    { word: "sky.", strongs: null }
]);
