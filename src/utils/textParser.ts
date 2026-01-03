
export interface ParsedWord {
    text: string;
    strongs?: string[];
    isPunctuation?: boolean;
}

/**
 * Parses KJV text with inline Strong's tags (e.g. "In <H123> the beginning")
 * into a list of word objects, merging tags with their preceding word.
 */
export const parseStrongsText = (rawText: string): ParsedWord[] => {
    // 1. Split by tags to isolate them
    // Regex matches <G123> or {G123} or <H123>
    const segmentRegex = /((?:<[GH]\d+>)|(?:\{[GH]\d+\}))/g;

    // Split: "Word <H123> word" -> ["Word ", "<H123>", " word"]
    const rawSegments = rawText.split(segmentRegex);

    const words: ParsedWord[] = [];

    // Helper to find the last "meangingful" word to attach to
    const getLastWordIndex = (): number => {
        for (let i = words.length - 1; i >= 0; i--) {
            // Skip purely whitespace nodes if we want to attach to the real word
            // But usually we just want the immediately preceding token?
            // User example: "beginning", " ", "God".
            // If text is "beginning <H123>", we have "beginning ", "<H123>".
            // "beginning " might be one token?
            // Let's tokenize text segments first.
            if (words[i].text.trim().length > 0) return i;
        }
        return -1;
    };

    rawSegments.forEach(segment => {
        if (!segment) return;

        // Check if it is a tag
        const tagMatch = segment.match(/^[<{]([GH]\d+)[}>]$/);

        if (tagMatch) {
            const strongsId = tagMatch[1];

            // Find word to attach to
            const targetIndex = getLastWordIndex();

            if (targetIndex !== -1) {
                const target = words[targetIndex];
                if (!target.strongs) target.strongs = [];
                target.strongs.push(strongsId);
            } else {
                // Orphan tag at start? Attach to next? Or create placeholder?
                // For now, attach to a placeholder or ignore
                // Let's create a placeholder
                // words.push({ text: "", strongs: [strongsId] });
            }
        } else {
            // It is text. Tokenize by spaces but preserve them?
            // Strategy: "In the beginning ".
            // We want ["In ", "the ", "beginning "].
            // Or ["In", " ", "the", " ", "beginning", " "].
            // User example had "In " (word+space).

            // Regex to match "Word" + "Optional Spaces"
            // const tokenRegex = /([^\s]+)(\s*)/g;
            // Actually, simplest is to just split by spaces and keep delimiters?
            // "In the beginning " -> ["In", " ", "the", " ", "beginning", " "]

            // Let's iterate char by char or use regex
            // capture everything that is NOT whitespace, then whitespace
            const tokens = segment.split(/(\s+)/);

            tokens.forEach(token => {
                if (!token) return;

                // If it's pure whitespace, add as is?
                // If previous was a word, maybe merge? 
                // User output: { text: "In ", strongs: null }.
                // This implies "In" + " ".

                // Let's just push everything as separate tokens for maximum safety
                // Then clean up if needed.
                // Actually, if we push "In" then " ", and next is <H123>
                // getLastWordIndex will skip " " and find "In". Perfect.

                words.push({ text: token });
            });
        }
    });

    // Post-processing: Merge trailing spaces into words if desired?
    // User example: { text: "beginning", strongs: "H123" }, { text: " " }
    // My logic: words=["beginning"], then push [" "].
    // If tag comes, it attaches to "beginning".
    // Result: "beginning" [H123], " ".
    // This matches user requirement perfectly.

    return words;
};
