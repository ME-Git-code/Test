"use client";

import { useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";

type EvaluationResult = {
  task_achievement: number;
  coherence_cohesion: number;
  lexical_resource: number;
  grammar_accuracy: number;
  overall_band: number;
  feedback: string;
  is_demo: boolean;
};

const DEFAULT_PROMPT =
  "Some people believe that unpaid community service should be a compulsory part of high school programmes. To what extent do you agree or disagree?";

export default function WritingPage() {
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  const [essay, setEssay] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const wordCount = useMemo(
    () => essay.trim().split(/\s+/).filter(Boolean).length,
    [essay]
  );

  const wordCountColor =
    wordCount < 250 ? "text-ielts-accent" : "text-ielts-success";

  async function handleSubmit() {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/evaluate-writing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, essay }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Evaluation failed.");
        return;
      }

      setResult(data);

      // Best-effort save to Supabase (client-side, non-blocking for UX)
      supabase
        .from("writing_attempts")
        .insert({
          prompt,
          essay_text: essay,
          word_count: wordCount,
          task_achievement: data.task_achievement,
          coherence_cohesion: data.coherence_cohesion,
          lexical_resource: data.lexical_resource,
          grammar_accuracy: data.grammar_accuracy,
          overall_band: data.overall_band,
          feedback: data.feedback,
        })
        .then(({ error: dbError }) => {
          if (dbError) console.error("Could not save writing attempt:", dbError.message);
        });
    } catch (e) {
      console.error(e);
      setError("Network error while evaluating essay. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="lg:col-span-2">
        <div className="cd-panel rounded-lg p-4">
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-ielts-navy">
            Task 2 Prompt
          </h2>
          <textarea
            className="h-40 w-full resize-none rounded border border-ielts-border p-3 text-sm focus:border-ielts-blue focus:outline-none"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
          <p className="mt-2 text-xs text-slate-500">
            You can edit the prompt above or use the default one provided.
          </p>
        </div>
      </div>

      <div className="lg:col-span-3">
        <div className="cd-panel flex h-[520px] flex-col rounded-lg p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wide text-ielts-navy">
              Your Essay
            </h2>
            <span className={`text-sm font-semibold ${wordCountColor}`}>
              {wordCount} words {wordCount < 250 ? "(min. 250 recommended)" : ""}
            </span>
          </div>
          <textarea
            className="cd-scroll flex-1 resize-none rounded border border-ielts-border p-3 text-sm leading-relaxed focus:border-ielts-blue focus:outline-none"
            placeholder="Type your essay here..."
            value={essay}
            onChange={(e) => setEssay(e.target.value)}
          />
          <div className="mt-3 flex justify-end gap-3">
            <button
              className="btn-secondary"
              onClick={() => setEssay("")}
              disabled={loading}
            >
              Clear
            </button>
            <button
              className="btn-primary"
              onClick={handleSubmit}
              disabled={loading || wordCount < 10}
            >
              {loading ? "Evaluating..." : "Submit for AI Evaluation"}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="lg:col-span-5 rounded border border-red-300 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {result && (
        <div className="lg:col-span-5">
          <div className="cd-panel rounded-lg p-6">
            {result.is_demo && (
              <div className="mb-4 rounded border border-ielts-warning bg-yellow-50 p-3 text-xs text-yellow-800">
                Demo mode: GEMINI_API_KEY is not configured (or the AI call
                failed), so this is a sample evaluation, not a real
                assessment.
              </div>
            )}
            <h2 className="mb-4 text-lg font-bold text-ielts-navy">
              Evaluation Result — Overall Band:{" "}
              <span className="text-ielts-blue">{result.overall_band.toFixed(1)}</span>
            </h2>
            <div className="mb-4 grid grid-cols-2 gap-4 md:grid-cols-4">
              <ScoreCard label="Task Achievement" value={result.task_achievement} />
              <ScoreCard label="Coherence & Cohesion" value={result.coherence_cohesion} />
              <ScoreCard label="Lexical Resource" value={result.lexical_resource} />
              <ScoreCard label="Grammatical Range" value={result.grammar_accuracy} />
            </div>
            <div className="rounded bg-ielts-light p-4 text-sm text-slate-700">
              <strong className="text-ielts-navy">Feedback: </strong>
              {result.feedback}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ScoreCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded border border-ielts-border bg-white p-3 text-center">
      <div className="text-2xl font-bold text-ielts-navy">{value.toFixed(1)}</div>
      <div className="text-xs text-slate-500">{label}</div>
    </div>
  );
}
