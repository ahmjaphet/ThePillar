import React from 'react';
import { parseStrongsText, ParsedWord } from '../src/utils/textParser';

interface VerseRendererProps {
    text: string;
    fontSize?: number;
    onWordClick?: (strongs: string) => void;
    highlightColor?: string;
}

const VerseRenderer: React.FC<VerseRendererProps> = ({
    text,
    fontSize = 18,
    onWordClick,
    highlightColor
}) => {
    const words = React.useMemo(() => parseStrongsText(text), [text]);

    return (
        <span className="verse-text" style={{ fontSize: `${fontSize}px` }}>
            {words.map((w, i) => {
                const hasStrongs = w.strongs && w.strongs.length > 0;

                if (hasStrongs && onWordClick) {
                    return (
                        <span
                            key={i}
                            className={`
                relative cursor-pointer transition-colors duration-200
                hover:text-teal-600 dark:hover:text-teal-400
                decoration-dotted decoration-2 underline-offset-4
                hover:underline
                ${highlightColor ? `bg-${highlightColor}-500/20` : ''}
              `}
                            onClick={(e) => {
                                e.stopPropagation();
                                // If multiple tags, maybe pass first or all? 
                                // For simplified interaction, pass the first one.
                                if (w.strongs) onWordClick(w.strongs[0]);
                                console.log("Word Click:", w.text, w.strongs);
                            }}
                            title={w.strongs?.join(', ')}
                        >
                            {w.text}
                        </span>
                    );
                }

                return <span key={i} className={highlightColor ? `bg-${highlightColor}-500/20` : ''}>{w.text}</span>;
            })}
        </span>
    );
};

export default VerseRenderer;
