import { NextRequest, NextResponse } from "next/server";
import { getServerSupabase } from "../../../lib/supabase";
import { scoreTest } from "../../../lib/rasch";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      module, // "reading" | "listening"
      test_title,
      user_answers, // Record<qid, answer>
      answer_key, // Record<qid, answer>
      item_difficulties, // Record<qid, number>
      user_id, // optional, null for anonymous
    } = body;

    if (!module || !answer_key || !user_answers) {
      return NextResponse.json(
        { error: "Missing required fields (module, user_answers, answer_key)." },
        { status: 400 }
      );
    }

    const { theta, bandScore, rawScore, maxScore } = scoreTest(
      user_answers,
      answer_key,
      item_difficulties || {}
    );

    const supabase = getServerSupabase();

    const { data, error } = await supabase
      .from("test_attempts")
      .insert({
        user_id: user_id ?? null,
        module,
        test_title: test_title || "Untitled Test",
        raw_score: rawScore,
        max_score: maxScore,
        theta,
        band_score: bandScore,
        answers: user_answers,
        item_difficulties: Object.values(item_difficulties || {}),
      })
      .select()
      .single();

    if (error) {
      // Still return the computed score even if DB insert fails,
      // so the user sees their result (common cause: table not yet created).
      console.error("Supabase insert error:", error.message);
      return NextResponse.json({
        theta,
        band_score: bandScore,
        raw_score: rawScore,
        max_score: maxScore,
        saved: false,
        warning:
          "Result computed successfully but could not be saved to the database. Check your Supabase setup / table schema.",
      });
    }

    return NextResponse.json({
      theta,
      band_score: bandScore,
      raw_score: rawScore,
      max_score: maxScore,
      saved: true,
      attempt: data,
    });
  } catch (err) {
    console.error("submit-reading route error:", err);
    return NextResponse.json(
      { error: "Failed to submit test." },
      { status: 500 }
    );
  }
}
