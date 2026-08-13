import { NextRequest, NextResponse } from "next/server";
import { getGeminiModel, safeParseJson } from "../../../lib/gemini";

export const runtime = "nodejs";

export type ParsedQuestion = {
  id: string;
  question_text: string;
  type: "multiple_choice" | "fill_blank" | "true_false_notgiven" | "matching";
  options?: string[];
  correct_answer: string;
  difficulty: number; // Rasch b parameter, roughly -3..3
};

export type ParsedTest = {
  title: string;
  passage_text: string;
  questions: ParsedQuestion[];
  is_demo: boolean;
};

async function extractPdfText(buffer: Buffer): Promise<string> {
  // Lazy import so the (large) pdf-parse module only loads for this route
  const pdfParse = (await import("pdf-parse")).default;
  const data = await pdfParse(buffer);
  return data.text || "";
}

function buildPrompt(rawText: string): string {
  return `You are converting an IELTS Reading/Listening test (extracted from a PDF) into
structured JSON. The raw extracted text may include a passage and a list of
numbered questions (multiple choice, fill-in-the-blank, True/False/Not Given,
or matching). Some formatting may be imperfect due to PDF extraction.

Raw text:
"""
${rawText.slice(0, 12000)}
"""

Return ONLY valid JSON (no markdown fences) in exactly this shape:
{
  "title": "short descriptive title for this test",
  "passage_text": "the reading passage or listening script text, cleaned up",
  "questions": [
    {
      "id": "q1",
      "question_text": "...",
      "type": "multiple_choice" | "fill_blank" | "true_false_notgiven" | "matching",
      "options": ["A) ...", "B) ..."] (omit or empty array if not multiple choice),
      "correct_answer": "the correct answer, inferred from the text if an answer key is present, otherwise your best expert judgment",
      "difficulty": a number between -3 and 3 estimating item difficulty (higher = harder)
    }
  ]
}
Make sure every question has a unique "id" like q1, q2, q3, etc, in order.`;
}

function buildMockTest(rawText: string): ParsedTest {
  // Very small heuristic fallback: split into lines, pick lines that look
  // like numbered questions ("1.", "2)", etc.), rest becomes passage.
  const lines = rawText.split("\n").map((l) => l.trim()).filter(Boolean);
  const questionLines = lines.filter((l) => /^\d+[.)]/.test(l));
  const passageLines = lines.filter((l) => !/^\d+[.)]/.test(l));

  const questions: ParsedQuestion[] = questionLines
    .slice(0, 10)
    .map((line, idx) => ({
      id: `q${idx + 1}`,
      question_text: line.replace(/^\d+[.)]\s*/, ""),
      type: "fill_blank",
      correct_answer: "",
      difficulty: 0,
    }));

  return {
    title: "Demo Test (AI parsing unavailable)",
    passage_text: passageLines.join(" ").slice(0, 4000) || rawText.slice(0, 4000),
    questions:
      questions.length > 0
        ? questions
        : [
            {
              id: "q1",
              question_text:
                "Demo mode: could not auto-detect questions. Add GEMINI_API_KEY for real PDF parsing.",
              type: "fill_blank",
              correct_answer: "",
              difficulty: 0,
            },
          ],
    is_demo: true,
  };
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No PDF file uploaded." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let rawText = "";
    try {
      rawText = await extractPdfText(buffer);
    } catch (extractErr) {
      console.error("PDF text extraction failed:", extractErr);
      return NextResponse.json(
        { error: "Could not read this PDF. Please check the file and try again." },
        { status: 400 }
      );
    }

    if (!rawText || rawText.trim().length < 20) {
      return NextResponse.json(
        { error: "This PDF appears to contain no extractable text (it may be scanned images)." },
        { status: 400 }
      );
    }

    const model = getGeminiModel();

    if (!model) {
      return NextResponse.json(buildMockTest(rawText));
    }

    try {
      const result = await model.generateContent(buildPrompt(rawText));
      const text = result.response.text();
      const parsed = safeParseJson<Omit<ParsedTest, "is_demo">>(text);

      if (!parsed || !parsed.questions || parsed.questions.length === 0) {
        return NextResponse.json(buildMockTest(rawText));
      }

      return NextResponse.json({ ...parsed, is_demo: false });
    } catch (aiError) {
      console.error("Gemini PDF parsing failed, falling back to demo:", aiError);
      return NextResponse.json(buildMockTest(rawText));
    }
  } catch (err) {
    console.error("parse-pdf route error:", err);
    return NextResponse.json({ error: "Failed to process PDF." }, { status: 500 });
  }
}
