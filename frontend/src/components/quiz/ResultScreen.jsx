import { useState } from "react";
import { LETTERS } from "../../constants/quiz.js";
import { formatDuration } from "../../utils/format.js";

function ScoreRing({ pct }) {
  const r = 54;
  const c = 2 * Math.PI * r;
  const color = pct >= 80 ? "#10b981" : pct >= 50 ? "#f59e0b" : "#ef4444";

  return (
    <svg viewBox="0 0 128 128" className="h-40 w-40 shrink-0 -rotate-90">
      <circle cx="64" cy="64" r={r} fill="none" strokeWidth="12" className="stroke-slate-100 dark:stroke-slate-800" />
      <circle
        cx="64"
        cy="64"
        r={r}
        fill="none"
        strokeWidth="12"
        strokeLinecap="round"
        stroke={color}
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct / 100)}
        style={{ transition: "stroke-dashoffset 1s ease-out" }}
      />
      <text
        x="64"
        y="64"
        transform="rotate(90 64 64)"
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-slate-900 text-2xl font-extrabold dark:fill-slate-100"
      >
        {pct}%
      </text>
    </svg>
  );
}

const getGradeMessage = (p) =>
  p >= 90 ? "Outstanding! 🏆" : p >= 70 ? "Great job! 🎉" : p >= 50 ? "Good effort — keep practising 💪" : "Time to revise — you'll get there 📚";

export default function ResultScreen({ outcome, questions, config, onRetry, onHome, onAsk }) {
  const [filter, setFilter] = useState("all");
  const { score, total, results, timeTaken } = outcome;
  const pct = total ? Math.round((score / total) * 100) : 0;
  const skipped = results.filter((r) => r.selected === null).length;
  const wrong = total - score - skipped;
  const byId = Object.fromEntries(questions.map((q) => [q.id, q]));

  const shown = results.filter((r) =>
    filter === "all" ? true : filter === "incorrect" ? !r.isCorrect && r.selected !== null : r.selected === null
  );

  return (
    <div className="pop space-y-6">
      {/* Result Bento Hero */}
      <div className="card flex flex-col items-center gap-6 p-6 sm:flex-row sm:p-8">
        <ScoreRing pct={pct} />
        <div className="flex-1 text-center sm:text-left">
          <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
            <span className="pill border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/70 dark:text-indigo-300">
              {config.subject}
            </span>
            <span className="pill capitalize">{config.difficulty}</span>
            <span className="pill">Saved to profile</span>
          </div>
          <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">{getGradeMessage(pct)}</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            You answered {score} of {total} questions correctly.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Correct", score, "text-emerald-600 dark:text-emerald-400"],
              ["Incorrect", wrong, "text-rose-600 dark:text-rose-400"],
              ["Skipped", skipped, "text-amber-600 dark:text-amber-400"],
              ["Time", formatDuration(timeTaken), "text-slate-900 dark:text-slate-100"],
            ].map(([k, v, c]) => (
              <div key={k} className="card-muted p-3">
                <div className={`text-xl font-extrabold ${c}`}>{v}</div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{k}</div>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap justify-center gap-2.5 sm:justify-start">
            <button className="btn btn-primary" onClick={onRetry}>Retry quiz</button>
            <button className="btn btn-ghost" onClick={onHome}>Back to dashboard</button>
          </div>
        </div>
      </div>

      {/* Review Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold tracking-tight">Answer Review</h2>
        <div className="inline-flex rounded-xl border border-slate-200/80 bg-white p-1 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {["all", "incorrect", "skipped"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                filter === f
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 && (
        <div className="card p-8 text-center text-sm font-medium text-slate-500 dark:text-slate-400">
          Nothing in this filter — great work!
        </div>
      )}

      <div className="space-y-4">
        {shown.map((r) => {
          const q = byId[r.id];
          return (
            <div key={r.id} className="card p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-base font-bold leading-snug">
                  {questions.indexOf(q) + 1}. {q.question}
                </h3>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                    r.isCorrect
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : r.selected === null
                        ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300"
                        : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
                  }`}
                >
                  {r.isCorrect ? "Correct" : r.selected === null ? "Skipped" : "Incorrect"}
                </span>
              </div>

              <div className="mt-4 space-y-2">
                {q.options.map((o, i) => {
                  const good = i === r.correct;
                  const bad = i === r.selected && !r.isCorrect;
                  return (
                    <div
                      key={i}
                      className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm ${
                        good
                          ? "border-emerald-400 bg-emerald-50/80 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100"
                          : bad
                            ? "border-rose-400 bg-rose-50/80 text-rose-950 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-100"
                            : "border-slate-200/80 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-800/30"
                      }`}
                    >
                      <b className="text-xs">{LETTERS[i]}.</b>
                      <span className="flex-1">{o}</span>
                      {good && <span className="text-xs font-semibold">✅ Correct</span>}
                      {bad && <span className="text-xs font-semibold">❌ Your answer</span>}
                    </div>
                  );
                })}
              </div>

              {r.explanation && (
                <div className="mt-4 rounded-xl border border-slate-200/70 bg-slate-50/80 px-3.5 py-2.5 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                  💡 {r.explanation}
                </div>
              )}

              {!r.isCorrect && (
                <button
                  className="btn btn-ghost mt-3.5 text-xs text-indigo-600 dark:text-indigo-400"
                  onClick={() =>
                    onAsk(
                      `Explain this ${config.subject} question with the correct reasoning, and find extra resources:\n${q.question}\nCorrect answer: ${q.options[r.correct]}`
                    )
                  }
                >
                  🤖 Explain with Sahayak
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
