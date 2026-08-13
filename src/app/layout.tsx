import type { Metadata } from "next";
// TypeScript may complain about side-effect CSS imports in some setups.
// @ts-ignore
import "./globals.css";

export const metadata: Metadata = {
  title: "IELTS Prep Platform",
  description:
    "Computer-based IELTS preparation platform: Writing, Reading, Listening with AI evaluation and Rasch-based scoring.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-ielts-light text-slate-800 antialiased">
        <header className="bg-ielts-navy text-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <a href="/" className="text-lg font-bold tracking-wide">
              IELTS <span className="text-ielts-blue">Prep Platform</span>
            </a>
            <nav className="flex gap-4 text-sm">
              <a href="/test" className="hover:underline">
                Reading / Listening
              </a>
              <a href="/writing" className="hover:underline">
                Writing
              </a>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
