import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, User, Bot, AlertCircle, BookOpen, Loader2, Mic, Volume2, Square } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { aiService } from '../src/services/aiService';

interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: number;
}

interface AIAssistantProps {
    isDarkMode: boolean;
    onNavigate: (book: string, chapter: number, verse: number) => void;
    apiKey?: string;
    modelName?: string;
}

const AIAssistant: React.FC<AIAssistantProps> = ({ isDarkMode, onNavigate, apiKey, modelName }) => {
    const [input, setInput] = useState('');
    const [messages, setMessages] = useState<Message[]>([
        {
            id: 'welcome',
            role: 'assistant',
            content: "Greetings. I am your study companion. Ask me to find verses, explain words, or summarize chapters.",
            timestamp: Date.now()
        }
    ]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [isListening, setIsListening] = useState(false);
    const [speakingId, setSpeakingId] = useState<string | null>(null);
    const recognitionRef = useRef<any>(null);
    const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);

    useEffect(() => {
        const loadVoices = () => {
            const voices = window.speechSynthesis.getVoices();
            if (voices.length > 0) {
                // Priority: Microsoft Natural > Google US English > Premium > Default English
                const preferred = voices.find(v => v.name.includes("Natural") && v.lang.startsWith("en")) ||
                    voices.find(v => v.name.includes("Google US English")) ||
                    voices.find(v => v.name.includes("Premium") && v.lang.startsWith("en")) ||
                    voices.find(v => v.lang.startsWith("en-US")) ||
                    voices[0];
                setSelectedVoice(preferred);
            }
        };

        loadVoices();
        window.speechSynthesis.onvoiceschanged = loadVoices;

        return () => {
            window.speechSynthesis.onvoiceschanged = null;
        };
    }, []);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Initializing service if key is present
    useEffect(() => {
        if (apiKey) {
            aiService.init(apiKey, modelName);
        }
    }, [apiKey, modelName]);

    // Cleanup speech synthesis on unmount
    useEffect(() => {
        return () => {
            window.speechSynthesis.cancel();
        };
    }, []);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const startListening = () => {
        if (isListening) {
            recognitionRef.current?.stop();
            setIsListening(false);
            return;
        }

        if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
            alert("Voice input is not supported in this browser.");
            return;
        }

        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        recognitionRef.current = recognition;

        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onstart = () => {
            setIsListening(true);
        };

        recognition.onresult = (event: any) => {
            const transcript = event.results[0][0].transcript;
            setInput(transcript);
            // Optional: Auto-send could be implemented here
        };

        recognition.onerror = (event: any) => {
            console.error("Speech recognition error", event.error);
            setIsListening(false);
        };

        recognition.onend = () => {
            setIsListening(false);
        };

        recognition.start();
    };

    const speakText = (text: string, id: string) => {
        if (speakingId === id) {
            window.speechSynthesis.cancel();
            setSpeakingId(null);
            return;
        }

        window.speechSynthesis.cancel();

        // Strip out the reference brackets [[...]] and {{...}} for smoother reading
        const cleanText = text.replace(/\[\[.*?\]\]/g, '').replace(/\{\{.*?\}\}/g, '');

        const utterance = new SpeechSynthesisUtterance(cleanText);
        if (selectedVoice) {
            utterance.voice = selectedVoice;
        }

        // Slight rate adjustment for more natural feel if using a default voice, 
        // but 'Natural' voices usually handle rate 1.0 well.
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        utterance.onend = () => setSpeakingId(null);

        setSpeakingId(id);
        window.speechSynthesis.speak(utterance);
    };

    const handleSend = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!input.trim()) return;

        if (!apiKey) {
            setError("Please add your Gemini API Key in Settings to use the AI Assistant.");
            return;
        }

        const userMsg: Message = {
            id: Date.now().toString(),
            role: 'user',
            content: input,
            timestamp: Date.now()
        };

        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsLoading(true);
        setError(null);

        try {
            const responseText = await aiService.generateResponse(userMsg.content);

            const botMsg: Message = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: responseText,
                timestamp: Date.now()
            };

            setMessages(prev => [...prev, botMsg]);
        } catch (err: any) {
            console.error(err);
            setError("Failed to get response. Please check your API Key and connection.");
        } finally {
            setIsLoading(false);
        }
    };

    // Function to parse text and render clickable references
    const renderContent = (text: string) => {
        // Pre-process text to convert special markers to markdown links
        const processedText = text
            // Convert [[Book 1:1]] -> [Book 1:1](verse://Book%201%3A1)
            // We lazily match content inside [[ ]]
            .replace(/\[\[(.*?)\]\]/g, (match, content) => {
                // URL encode the content to ensure it's safe in the href
                return `[${content}](verse://${encodeURIComponent(content)})`;
            })
            // Convert {{G123}} -> [G123](strongs://G123)
            .replace(/\{\{(.*?)\}\}/g, (match, content) => {
                return `[${content}](strongs://${encodeURIComponent(content)})`;
            });

        return (
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                    // Override link rendering for Verse and Strongs actions
                    a: ({ href, children, ...props }) => {
                        if (href?.startsWith('verse://')) {
                            const decoded = decodeURIComponent(href.replace('verse://', ''));
                            // Attempt to parse "John 3:16" or "1 John 1:9"
                            const refMatch = decoded.match(/^([1-3]?\s?[A-Za-z]+)\s(\d+):(\d+)$/);

                            if (refMatch) {
                                const [_, book, chapter, verse] = refMatch;
                                return (
                                    <button
                                        onClick={() => onNavigate(book.trim(), parseInt(chapter), parseInt(verse))}
                                        className="inline-flex items-center gap-1 px-1.5 py-0.5 mx-0.5 rounded-md bg-teal-500/10 text-teal-600 hover:bg-teal-500/20 font-bold text-xs cursor-pointer transition-colors border border-teal-500/20 align-middle"
                                        title="Jump to verse"
                                    >
                                        <BookOpen size={10} />
                                        {children}
                                    </button>
                                );
                            }
                        }
                        if (href?.startsWith('strongs://')) {
                            // Placeholder for Strongs interaction if we added it to onNavigate or a new prop
                            // For now just render styled text
                            return <span className="text-amber-600 font-mono text-xs bg-amber-500/10 px-1 rounded">{children}</span>;
                        }

                        return (
                            <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`underline decoration-teal-500/30 hover:decoration-teal-500 transition-all ${isDarkMode ? 'text-teal-400' : 'text-teal-600'}`}
                                {...props}
                            >
                                {children}
                            </a>
                        );
                    },
                    // Typography styling
                    h1: ({ children }) => <h1 className={`text-lg font-bold mt-4 mb-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{children}</h1>,
                    h2: ({ children }) => <h2 className={`text-base font-bold mt-3 mb-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{children}</h2>,
                    h3: ({ children }) => <h3 className={`text-sm font-bold mt-3 mb-1 uppercase tracking-wide opacity-80 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{children}</h3>,
                    p: ({ children }) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,
                    ul: ({ children }) => <ul className="list-disc pl-6 mb-2 space-y-1 marker:text-teal-500">{children}</ul>,
                    ol: ({ children }) => <ol className="list-decimal pl-6 mb-2 space-y-2 marker:text-teal-500 font-medium">{children}</ol>,
                    li: ({ children }) => <li className="pl-1 leading-relaxed">{children}</li>,
                    strong: ({ children }) => <strong className={`font-black ${isDarkMode ? 'text-teal-400' : 'text-teal-600'}`}>{children}</strong>,
                    em: ({ children }) => <em className="italic opacity-80">{children}</em>,
                    blockquote: ({ children }) => (
                        <blockquote className={`border-l-4 pl-4 my-2 italic ${isDarkMode ? 'border-teal-500/30 bg-teal-500/5' : 'border-teal-500/30 bg-teal-50'}`}>
                            {children}
                        </blockquote>
                    ),
                    table: ({ children }) => <div className="overflow-x-auto my-4"><table className="min-w-full divide-y divide-slate-200/20">{children}</table></div>,
                    th: ({ children }) => <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider opacity-70 bg-black/5">{children}</th>,
                    td: ({ children }) => <td className="px-3 py-2 whitespace-nowrap text-sm border-t border-slate-200/10">{children}</td>,
                    code: ({ children }) => <code className="bg-black/10 px-1.5 py-0.5 rounded text-xs font-mono">{children}</code>
                }}
            >
                {processedText}
            </ReactMarkdown>
        );
    };

    return (
        <div className="flex flex-col h-full animate-in fade-in duration-500">
            <header className={`px-6 py-3 border-b flex items-center gap-3 ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                <div className="w-8 h-8 rounded-lg overflow-hidden shadow-lg border border-teal-500/20">
                    <img src="/logo.png" alt="AI" className="w-full h-full object-cover" />
                </div>
                <div>
                    <h2 className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>AI Companion</h2>
                    <p className="text-[10px] opacity-50 font-mono uppercase tracking-widest">Powered by Gemini</p>
                </div>
            </header>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                {messages.map((msg) => (
                    <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        {msg.role === 'assistant' && (
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-1 ${isDarkMode ? 'bg-slate-800 text-teal-400' : 'bg-slate-100 text-teal-600'}`}>
                                <Bot size={14} />
                            </div>
                        )}

                        <div className={`relative group max-w-[90%] rounded-2xl p-3 md:p-4 shadow-sm leading-relaxed
              ${msg.role === 'user'
                                ? (isDarkMode ? 'bg-teal-600 text-white' : 'bg-teal-500 text-white')
                                : (isDarkMode ? 'bg-[#0F172A] border border-slate-800 text-slate-300' : 'bg-white border border-slate-200 text-slate-700')
                            }
            `}>
                            {renderContent(msg.content)}

                            {msg.role === 'assistant' && (
                                <button
                                    onClick={() => speakText(msg.content, msg.id)}
                                    className={`absolute -bottom-8 left-0 p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity ${isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-400 hover:text-slate-900'}`}
                                    title="Read Aloud"
                                >
                                    {speakingId === msg.id ? <Square size={16} className="fill-current" /> : <Volume2 size={16} />}
                                </button>
                            )}
                        </div>

                        {msg.role === 'user' && (
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 ${isDarkMode ? 'bg-slate-700 text-slate-300' : 'bg-slate-200 text-slate-600'}`}>
                                <User size={16} />
                            </div>
                        )}
                    </div>
                ))}
                {isLoading && (
                    <div className="flex gap-4">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${isDarkMode ? 'bg-slate-800 text-teal-400' : 'bg-slate-100 text-teal-600'}`}>
                            <Bot size={16} />
                        </div>
                        <div className={`p-4 rounded-2xl flex items-center gap-2 ${isDarkMode ? 'bg-[#0F172A]' : 'bg-white'}`}>
                            <Loader2 size={16} className="animate-spin text-teal-500" />
                            <span className="text-xs opacity-50">Examining scriptures...</span>
                        </div>
                    </div>
                )}
                {error && (
                    <div className="flex justify-center">
                        <div className="bg-red-500/10 text-red-500 text-xs font-bold px-4 py-2 rounded-lg flex items-center gap-2">
                            <AlertCircle size={14} /> {error}
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            <div className={`p-4 md:p-6 border-t ${isDarkMode ? 'border-slate-800 bg-[#020617]' : 'border-slate-100 bg-[#FFFFF0]'}`}>
                <form onSubmit={handleSend} className="max-w-4xl mx-auto relative group flex gap-2">
                    <div className="relative flex-1">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Ask a question..."
                            disabled={isLoading}
                            className={`w-full p-4 pr-14 rounded-2xl border outline-none transition-all shadow-sm
                ${isDarkMode
                                    ? 'bg-slate-900/50 border-slate-700 text-white placeholder:text-slate-600 focus:border-teal-500'
                                    : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:shadow-md'
                                }
              `}
                        />
                        <button
                            type="button"
                            onClick={startListening}
                            className={`absolute right-2 top-2 p-2.5 rounded-xl transition-all ${isListening ? 'bg-red-500 text-white animate-pulse' : 'text-slate-400 hover:text-teal-500'}`}
                            title="Voice Input"
                        >
                            <Mic size={18} />
                        </button>
                    </div>

                    <button
                        type="submit"
                        disabled={!input.trim() || isLoading}
                        className="p-4 rounded-2xl bg-teal-500 text-white shadow-lg shadow-teal-500/20 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100 transition-all"
                    >
                        <Send size={20} />
                    </button>
                </form>
                {!apiKey && (
                    <p className="text-center mt-2 text-[10px] text-amber-500 font-medium">
                        * ⚠️ API Key required. Go to Settings to configure.
                    </p>
                )}
            </div>
        </div>
    );
};

export default AIAssistant;
