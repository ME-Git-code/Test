import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY || "";

export function getGeminiModel(modelName: string = "gemini-2.5-flash") {
  if (!apiKey) return null;
  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({ model: modelName });
}

/**
 * Strips markdown code fences (```json ... ```) that Gemini sometimes
 * wraps around JSON responses, then parses safely.
 */
export function safeParseJson<T>(text: string): T | null {
  try {
    const cleaned = text
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}
