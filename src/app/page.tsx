export default function HomePage() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <section className="cd-panel rounded-lg p-6 shadow-sm">
        <h2 className="mb-2 text-xl font-bold text-ielts-navy">
          Reading &amp; Listening
        </h2>
        <p className="mb-4 text-sm text-slate-600">
          Upload a PDF test (reading passage or listening script with
          questions) and an optional MP3/WAV audio file. The system extracts
          questions automatically and computes your ability score (Theta)
          using the Rasch model after you finish.
        </p>
        <a href="/test" className="btn-primary inline-block">
          Start Reading / Listening Test
        </a>
      </section>

      <section className="cd-panel rounded-lg p-6 shadow-sm">
        <h2 className="mb-2 text-xl font-bold text-ielts-navy">Writing</h2>
        <p className="mb-4 text-sm text-slate-600">
          Write your Task 2 essay in the CD-IELTS style editor with a live
          word counter, then get an instant AI-powered band score across all
          four official criteria.
        </p>
        <a href="/writing" className="btn-primary inline-block">
          Start Writing Task
        </a>
      </section>
    </div>
  );
}
