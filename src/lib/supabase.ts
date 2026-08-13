import { createClient, SupabaseClient } from "@supabase/supabase-js";

// Placeholder values let the app build and run (in demo mode) even when
// Supabase env vars are not configured yet, instead of crashing at build/boot.
const PLACEHOLDER_URL = "https://placeholder.supabase.co";
const PLACEHOLDER_KEY = "placeholder-anon-key";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || PLACEHOLDER_URL;
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || PLACEHOLDER_KEY;

export const isSupabaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

// Client-side / browser client (anon key, RLS-protected)
export const supabase: SupabaseClient = createClient(
  supabaseUrl,
  supabaseAnonKey
);

// Server-side client using the service role key (used only inside API routes,
// never exposed to the browser). Falls back to anon/placeholder key if the
// service key is not set, so the app does not crash during local/demo setup.
export function getServerSupabase(): SupabaseClient {
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || supabaseAnonKey;
  return createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });
}

export type TestAttemptRow = {
  id?: string;
  created_at?: string;
  user_id?: string | null;
  module: "reading" | "listening";
  test_title: string;
  raw_score: number;
  max_score: number;
  theta: number;
  band_score: number;
  answers: Record<string, string>;
  item_difficulties: number[];
};

export type WritingAttemptRow = {
  id?: string;
  created_at?: string;
  user_id?: string | null;
  prompt: string;
  essay_text: string;
  word_count: number;
  task_achievement: number;
  coherence_cohesion: number;
  lexical_resource: number;
  grammar_accuracy: number;
  overall_band: number;
  feedback: string;
};
