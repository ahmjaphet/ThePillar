
import { useState, useRef, useEffect } from 'react';
import { Volume2, Loader2, StopCircle } from 'lucide-react';

interface PlayVerseProps {
    text: string;
    reference?: string;
}

export const PlayVerse = ({ text, reference }: PlayVerseProps) => {
    const [loading, setLoading] = useState(false);
    const [playing, setPlaying] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        // Cleanup audio on unmount
        return () => {
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
            }
        };
    }, []);

    const handlePlay = async () => {
        if (playing) {
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current.currentTime = 0;
            }
            setPlaying(false);
            return;
        }

        setLoading(true);
        try {
            const response = await fetch('/.netlify/functions/tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text })
            });

            if (!response.ok) {
                throw new Error(`TTS Error: ${response.statusText}`);
            }

            const data = await response.json();

            // Handle the assumed base64 or text fallback
            if (data.audioData) {
                // If it's pure base64
                const audioSrc = `data:audio/mp3;base64,${data.audioData}`;

                // Or if it was text (fallback scenario from backend), we might want to warn
                // But let's try to play it.

                const audio = new Audio(audioSrc);
                audioRef.current = audio;

                audio.onended = () => {
                    setPlaying(false);
                    setLoading(false);
                };

                audio.oncanplaythrough = () => {
                    setLoading(false);
                    setPlaying(true);
                    audio.play().catch(e => {
                        console.error("Playback failed", e);
                        setPlaying(false);
                    });
                };

                // Trigger load
                // (New Audio() usually loads automatically)

            } else {
                console.warn("No audio data returned, falling back to browser TTS");
                // Fallback to browser TTS if backend fails/returns generic text
                const u = new SpeechSynthesisUtterance(text);
                u.lang = 'en-GB';
                // Try to find a good voice
                const voices = window.speechSynthesis.getVoices();
                const gbVoice = voices.find(v => v.lang === 'en-GB' && v.name.includes("Google")) || voices.find(v => v.lang === 'en-GB');
                if (gbVoice) u.voice = gbVoice;

                u.onstart = () => { setLoading(false); setPlaying(true); };
                u.onend = () => setPlaying(false);
                window.speechSynthesis.speak(u);
            }

        } catch (err) {
            console.error("Failed to play audio:", err);
            setLoading(false);
            alert("Failed to generate audio. Please try again.");
        }
    };

    return (
        <button
            onClick={handlePlay}
            disabled={loading}
            className={`p-2 rounded-full hover:bg-gray-100 transition-colors ${playing ? 'text-primary' : 'text-gray-500'}`}
            title="Play Verse (UK Natural Voice)"
        >
            {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
            ) : playing ? (
                <StopCircle className="w-5 h-5" />
            ) : (
                <Volume2 className="w-5 h-5" />
            )}
        </button>
    );
};
