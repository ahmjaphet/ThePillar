
import React, { useState, useRef } from 'react';
import { Play, Square, Loader2, Volume2 } from 'lucide-react';

interface PlayVerseProps {
    text: string;
    reference: string; // e.g., "John 3:16"
}

export const PlayVerse: React.FC<PlayVerseProps> = ({ text, reference }) => {
    const [isLoading, setIsLoading] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    const handlePlay = async () => {
        if (isPlaying) {
            audioRef.current?.pause();
            setIsPlaying(false);
            return;
        }

        setIsLoading(true);
        try {
            // Check if we already have the audio src
            if (audioRef.current?.src) {
                audioRef.current.play();
                setIsPlaying(true);
                setIsLoading(false);
                return;
            }

            // Fetch from backend
            const response = await fetch('/.netlify/functions/tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: `Reading ${reference}. ${text}` }),
            });

            if (!response.ok) {
                throw new Error('TTS Request failed');
            }

            const data = await response.json();

            // Assuming data.audioData is base64
            // If the model returned text, we can't play it, we'll log it.
            // For "Natural Voice" via standard API, we expect base64 if we configured it right
            // or if we used a specific Speech endpoint.
            // Since we Are hacking a bit for "Gemini 2.5", let's handle the base64 string.

            if (data.audioData) {
                // Clean base64 if needed
                const audioSrc = `data:audio/mp3;base64,${data.audioData}`;
                const audio = new Audio(audioSrc);

                audio.onended = () => setIsPlaying(false);
                audio.onerror = (e) => {
                    console.error("Audio Playback Error", e);
                    setIsPlaying(false);
                };

                audioRef.current = audio;
                await audio.play();
                setIsPlaying(true);
            } else {
                console.warn("No audio data returned", data);
                alert("Voice generation not available for this verse.");
            }

        } catch (err) {
            console.error(err);
            alert("Failed to load voice.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <button
            onClick={handlePlay}
            disabled={isLoading}
            className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-full transition-colors text-sm font-medium"
            title="Play Natural UK Voice"
        >
            {isLoading ? (
                <Loader2 size={16} className="animate-spin" />
            ) : isPlaying ? (
                <Square size={16} fill="currentColor" />
            ) : (
                <Volume2 size={16} />
            )}
            <span className="hidden sm:inline">{isPlaying ? "Stop" : "Listen"}</span>
        </button>
    );
};
