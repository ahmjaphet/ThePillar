import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from "@google/generative-ai";

export class AIService {
    private genAI: GoogleGenerativeAI | null = null;
    private model: any = null;
    private chatSession: any = null;

    constructor() {
        this.init();
    }

    init(apiKey?: string, modelName: string = "gemini-2.5-flash") {
        // Use import.meta.env (standard Vite) or check if process is defined (safe fallback)
        let envKey = import.meta.env.VITE_GEMINI_API_KEY;
        try {
            if (typeof process !== 'undefined' && process.env && process.env.VITE_GEMINI_API_KEY) {
                envKey = envKey || process.env.VITE_GEMINI_API_KEY;
            }
        } catch (e) {
            // Ignore process reference errors
        }

        const finalApiKey = apiKey || envKey;

        if (!finalApiKey) {
            console.error("CRITICAL: API Key is missing! Check your .env.local file.");
            return;
        }

        this.genAI = new GoogleGenerativeAI(finalApiKey);

        this.model = this.genAI.getGenerativeModel({
            model: modelName,
            systemInstruction: {
                role: "system",
                parts: [{
                    text: `
                    You are a Bible Study Assistant for "The Pillar" app.
                    RULES:
                    1. Cite verses as: [[Book Chapter:Verse]]. Example: [[John 3:16]].
                    2. Include Strong's numbers: {{StrongNumber}}. Example: {{G26}}.
                    3. Keep responses concise and clearly formatted using Markdown (bold for emphasis, bullet points for lists).
                    4. Use KJV by default.
                    5. Redirect non-biblical queries.
                    6. FOR GREEK/HEBREW: Always include the transliteration or pronunciation. Format: "Original (Transliteration GNumber)". Example: "the Word" (ὁ λόγος [ho logos] {{G3056}}).
                    7. Do not show raw syntax like asterisks; use proper bolding/italics.
                    8. Use numbered lists or bullet points for complex explanations.
                `}]
            }
        });

        // Initialize chat session
        this.chatSession = this.model.startChat({
            history: [],
            generationConfig: {
                maxOutputTokens: 2000,
                temperature: 0.7,
            },
        });
    }

    async generateResponse(prompt: string): Promise<string> {
        // Ensure service is ready
        if (!this.chatSession) {
            this.init();
            if (!this.chatSession) {
                return "The Bible Study Assistant is currently unavailable. Please check your connection or API key.";
            }
        }

        try {
            const result = await this.chatSession.sendMessage(prompt);
            // In the 2026 SDK, you can access text directly or via result.response.text()
            const response = await result.response;
            return response.text();
        } catch (error: any) {
            console.error("AI Error:", error);

            // Helpful user-facing error messages
            if (error.message?.includes("429")) {
                return "I'm a bit overwhelmed with requests right now. Please wait a minute and try again.";
            }
            return "I encountered an error while searching the scriptures. Please try again.";
        }
    }
}

export const aiService = new AIService();