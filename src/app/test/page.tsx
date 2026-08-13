"use client";

import { useEffect, useRef, useState } from "react";
import type { ParsedTest, ParsedQuestion } from "../../app/api/parse-pdf/route";

type ResultState = {
  theta: number;
  band_score: number;
  raw_score: number;
  max_score: number;
  saved: boolean;
  warning?: string;
};

const DEFAULT_DURATION_SEC = 60 * 60; // 60 minutes

export default function TestPage() {
  const [module, setModule] = useState<"reading" | "listening">("reading");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  const [test, setTest] = useState<ParsedTest | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [parsing, setParsing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ResultState | null>(null);

  const [secondsLeft, setSecondsLeft] = useState(DEFAULT_DURATION_SEC);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!timerRunning) return;
    timerRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(timerRef.current!);
          setTimerRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timerRunning]);

  function formatTime(totalSeconds: number) {
    const m = Math.floor(totalSeconds / 60)
      .toString()
      .padStart(2, "0");
    const s = (totalSeconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  }

  function handleAudioSelect(file: File | null) {
    setAudioFile(file);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(file ? URL.createObjectURL(file) : null);
  }

  async function handleParsePdf() {
    if (!pdfFile) {
      setError("Please select a PDF file first.");
      return;
    }
    setParsing(true);
    setError(null);
    setResult(null);
    setTest(null);
    setAnswers({});

    try {
      const formData = new FormData();
      formData.append("file", pdfFile);

      const res = await fetch("/api/parse-pdf", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to parse PDF.");
        return;
      }

      setTest(data);
      setSecondsLeft(DEFAULT_DURATION_SEC);
      setTimerRunning(true);
    } catch (e) {
      console.error(e);
      setError("Network error while parsing PDF.");
    } finally {
      setParsing(false);
    }
  }

  function updateAnswer(qid: string, value: string) {
    setAnswers((prev) => ({ ...prev, [qid]: value }));
  }

  async function handleSubmitTest() {
    if (!test) return;
    setSubmitting(true);
    setError(null);
    setTimerRunning(false);

    const answerKey: Record<string, string> = {};
    const difficulties: Record<string, number> = {};
    test.questions.forEach((q) => {
      answerKey[q.id] = q.correct_answer || "";
      difficulties[q.id] = q.difficulty ?? 0;
    });

    try {
      const res = await fetch("/api/submit-reading", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          module,
          test_title: test.title,
          user_answers: answers,
          answer_key: answerKey,
          item_difficulties: difficulties,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to submit test.");
        return;
      }
      setResult(data);
    } catch (e) {
      console.error(e);
      setError("Network error while submitting test.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {!test && (
        <div className="cd-panel rounded-lg p-6">
          <h2 className="mb-4 text-lg font-bold text-ielts-navy">
            Upload Your Test
          </h2>

          <div className="mb-4 flex gap-3">
            <button
              className={`rounded px-4 py-2 text-sm font-semibold ${
                module === "reading"
                  ? "bg-ielts-blue text-white"
                  : "border border-ielts-border text-slate-600"
              }`}
              onClick={() => setModule("reading")}
            >
              Reading
            </button>
            <button
              className={`rounded px-4 py-2 text-sm font-semibold ${
                module === "listening"
                  ? "bg-ielts-blue text-white"
                  : "border border-ielts-border text-slate-600"
              }`}
              onClick={() => setModule("listening")}
            >
              Listening
            </button>
          </div>

          <div className="mb-4">
            <label className="mb-1 block text-sm font-semibold text-slate-700">
              Test PDF (passage/script + questions) *
            </label>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
              className="block w-full text-sm"
            />
          </div>

          {module === "listening" && (
            <div className="mb-4">
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Audio file (MP3 or WAV)
              </label>
              <input
                type="file"
                accept="audio/mpeg,audio/wav,.mp3,.wav"
                onChange={(e) => handleAudioSelect(e.target.files?.[0] || null)}
                className="block w-full text-sm"
              />
            </div>
          )}

          {error && (
            <div className="mb-4 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <button
            className="btn-primary"
            onClick={handleParsePdf}
            disabled={parsing || !pdfFile}
          >
            {parsing ? "Parsing PDF with AI..." : "Extract Test & Start"}
          </button>
        </div>
      )}

      {test && !result && (
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-ielts-navy">{test.title}</h2>
            <div className="flex items-center gap-3">
              <span className="timer-badge">{formatTime(secondsLeft)}</span>
              <button
                className="btn-primary"
                onClick={handleSubmitTest}
                disabled={submitting}
              >
                {submitting ? "Submitting..." : "Submit Test"}
              </button>
            </div>
          </div>

          {test.is_demo && (
            <div className="mb-4 rounded border border-ielts-warning bg-yellow-50 p-3 text-xs text-yellow-800">
              Demo mode: GEMINI_API_KEY is not configured (or AI parsing
              failed), so questions were extracted using a basic fallback
              parser and may be incomplete.
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="cd-panel cd-scroll h-[560px] overflow-y-auto rounded-lg p-4">
              <h3 className="mb-2 text-sm font-bold uppercase text-ielts-navy">
                {module === "listening" ? "Script / Audio" : "Passage"}
              </h3>
              {module === "listening" && audioUrl && (
                <audio controls src={audioUrl} className="mb-4 w-full" />
              )}
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                {test.passage_text}
              </p>
            </div>

            <div className="cd-panel cd-scroll h-[560px] overflow-y-auto rounded-lg p-4">
              <h3 className="mb-3 text-sm font-bold uppercase text-ielts-navy">
                Questions ({test.questions.length})
              </h3>
              <div className="space-y-4">
                {test.questions.map((q, idx) => (
                  <QuestionBlock
                    key={q.id}
                    index={idx + 1}
                    question={q}
                    value={answers[q.id] || ""}
                    onChange={(val) => updateAnswer(q.id, val)}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {result && (
        <div className="cd-panel rounded-lg p-6">
          <h2 className="mb-4 text-lg font-bold text-ielts-navy">Your Result</h2>
          {result.warning && (
            <div className="mb-4 rounded border border-ielts-warning bg-yellow-50 p-3 text-xs text-yellow-800">
              {result.warning}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <ResultCard label="Raw Score" value={`${result.raw_score}/${result.max_score}`} />
            <ResultCard label="Theta (θ)" value={result.theta.toFixed(2)} />
            <ResultCard label="Estimated Band" value={result.band_score.toFixed(1)} />
            <ResultCard label="Saved to DB" value={result.saved ? "Yes" : "No"} />
          </div>
          <button
            className="btn-secondary mt-6"
            onClick={() => {
              setTest(null);
              setResult(null);
              setAnswers({});
              setPdfFile(null);
              setAudioFile(null);
              setAudioUrl(null);
            }}
          >
            Take Another Test
          </button>
        </div>
      )}
    </div>
  );
}

function QuestionBlock({
  index,
  question,
  value,
  onChange,
}: {
  index: number;
  question: ParsedQuestion;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="border-b border-ielts-border pb-3">
      <p className="mb-2 text-sm font-semibold text-slate-800">
        {index}. {question.question_text}
      </p>
      {question.type === "multiple_choice" && question.options?.length ? (
        <div className="space-y-1">
          {question.options.map((opt) => (
            <label key={opt} className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name={question.id}
                checked={value === opt}
                onChange={() => onChange(opt)}
              />
              {opt}
            </label>
          ))}
        </div>
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Your answer"
          className="w-full rounded border border-ielts-border px-2 py-1 text-sm focus:border-ielts-blue focus:outline-none"
        />
      )}
    </div>
  );
}

function ResultCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border border-ielts-border bg-white p-3 text-center">
      <div className="text-2xl font-bold text-ielts-navy">{value}</div>
      <div className="text-xs text-slate-500">{label}</div>
    </div>
  );
}
