import { NextRequest, NextResponse } from "next/server";
import { getGeminiModel, safeParseJson } from "../../../lib/gemini";

export const runtime = "nodejs";

type WritingEvaluation = {
  task_achievement: number;
  coherence_cohesion: number;
  lexical_resource: number;
  grammar_accuracy: number;
  overall_band: number;
  feedback: string;
  is_demo: boolean;
};

function buildPrompt(prompt: string, essay: string): string {
  return `You are a certified IELTS Writing examiner. Evaluate the essay below strictly
according to the official IELTS Task 2 band descriptors (0.0 - 9.0 scale, in 0.5
increments) across these four criteria:
- Task Achievement
- Coherence and Cohesion
- Lexical Resource
- Grammatical Range and Accuracy

Essay prompt: "${prompt}"

Essay text:
"""
${essay}
"""

Respond with ONLY valid JSON, no markdown fences, no explanation outside the JSON,
in exactly this shape:
{
  "task_achievement": number,
  "coherence_cohesion": number,
  "lexical_resource": number,
  "grammar_accuracy": number,
  "overall_band": number,
  "feedback": "2-4 sentences of constructive feedback in English"
}`;
}

function buildMockEvaluation(essay: string): WritingEvaluation {
  const wordCount = essay.trim().split(/\s+/).filter(Boolean).length;
  const lengthFactor = Math.min(1, wordCount / 250);
  const base = 5.5 + lengthFactor * 1.0;
  const round = (n: number) => Math.round(n * 2) / 2;

  return {
    task_achievement: round(base),
    coherence_cohesion: round(base + 0.5),
    lexical_resource: round(base),
    grammar_accuracy: round(base - 0.5),
    overall_band: round(base),
    feedback:
      "Demo mode: this is a sample evaluation because no live AI evaluation was available. Add a valid GEMINI_API_KEY to receive a real, detailed assessment of your essay.",
    is_demo: true,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const prompt: string = body.prompt || "";
    const essay: string = body.essay || "";

    if (!essay || essay.trim().split(/\s+/).filter(Boolean).length < 10) {
      return NextResponse.json(
        { error: "Essay is too short to evaluate (minimum ~10 words)." },
        { status: 400 }
      );
    }

    const model = getGeminiModel();

    // Safe fallback: no API key configured
    if (!model) {
      return NextResponse.json(buildMockEvaluation(essay));
    }

    try {
      const result = await model.generateContent(buildPrompt(prompt, essay));
      const text = result.response.text();
      const parsed = safeParseJson<Omit<WritingEvaluation, "is_demo">>(text);

      if (!parsed) {
        return NextResponse.json(buildMockEvaluation(essay));
      }

      return NextResponse.json({ ...parsed, is_demo: false });
    } catch (aiError) {
      console.error("Gemini evaluation failed, falling back to demo:", aiError);
      return NextResponse.json(buildMockEvaluation(essay));
    }
  } catch (err) {
    console.error("evaluate-writing route error:", err);
    return NextResponse.json(
      { error: "Failed to evaluate essay." },
      { status: 500 }
    );
  }
}
