import { useState } from "react";
import {
  DEFAULT_QUESTION_COUNT,
  DIFFICULTIES,
  QUESTION_COUNT_OPTIONS,
  SECONDS_PER_QUESTION,
  SUBJECTS,
} from "../../constants/quiz.js";
import { formatDuration } from "../../utils/format.js";

function scoreBadgeClass(pct) {
  if (pct >= 80) return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-900";
  if (pct >= 50) return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-900";
  return "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-900";
}

export default function SetupScreen({ onStart, busy, userName, history, questionCounts, onClear, onAsk }) {
  const [subject, setSubject] = useState(SUBJECTS[0].id);
  const [difficulty, setDifficulty] = useState("easy");
  const [count, setCount] = useState(DEFAULT_QUESTION_COUNT);
  const [customCount, setCustomCount] = useState(String(DEFAULT_QUESTION_COUNT));
  const [timed, setTimed] = useState(false);

  const availableCount = questionCounts?.[subject]?.[difficulty] ?? 20;
  const presets = QUESTION_COUNT_OPTIONS.filter((n) => n <= availableCount);
  const effectiveCount = Math.min(Math.max(1, count || 1), availableCount);
  const firstName = userName?.trim()?.split(/\s+/)[0] || "Learner";
  const activeDifficultyLabel = DIFFICULTIES.find((d) => d.id === difficulty)?.label || difficulty;

  const subjectBestMap = history.reduce((acc, item) => {
    const pct = item.total ? Math.round((item.score / item.total) * 100) : 0;
    acc[item.subject] = Math.max(acc[item.subject] ?? -1, pct);
    return acc;
  }, {});

  const selectPreset = (n) => {
    setCount(n);
    setCustomCount(String(n));
  };

  const handleCustomChange = (e) => {
    const raw = e.target.value;
    setCustomCount(raw);
    const parsed = Number.parseInt(raw, 10);
    if (Number.isFinite(parsed) && parsed >= 1) {
      setCount(Math.min(parsed, availableCount));
    }
  };

  const handleCustomBlur = () => {
    setCustomCount(String(effectiveCount));
    setCount(effectiveCount);
  };

  const best = history.length ? Math.max(...history.map((h) => Math.round((h.score / h.total) * 100))) : 0;
  const avg = history.length ? Math.round(history.reduce((s, h) => s + (h.score / h.total) * 100, 0) / history.length) : 0;

  return (
    <div className="pop space-y-6">
      {/* Top Bento Overview Row */}
      <section className="grid gap-4 lg:grid-cols-12">
        <div className="card flex flex-col justify-between p-6 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="pill border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/70 dark:text-indigo-300">
                ✨ Practice Dashboard
              </span>
              <span className="pill">3 Difficulty Tiers</span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Ready to test yourself, {firstName}?
            </h1>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              Configure your subject, difficulty, and quiz length below. Every attempt is saved to your profile.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="pill">4 CS Subjects</span>
            <span className="pill">Randomized Order</span>
            <span className="pill">Sahayak AI Tutor</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 lg:col-span-5">
          {[
            { label: "Quizzes", value: history.length, icon: "📝", tone: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-300" },
            { label: "Best Score", value: `${best}%`, icon: "🏆", tone: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-300" },
            { label: "Average", value: `${avg}%`, icon: "📈", tone: "bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-blue-300" },
          ].map((stat) => (
            <div key={stat.label} className="card flex flex-col justify-between p-4 sm:p-5">
              <span className={`grid h-9 w-9 place-items-center rounded-xl text-base ${stat.tone}`}>
                {stat.icon}
              </span>
              <div className="mt-4">
                <div className="text-2xl font-extrabold tracking-tight sm:text-3xl">{stat.value}</div>
                <div className="mt-0.5 text-xs font-semibold text-slate-500 dark:text-slate-400">{stat.label}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Main Bento Grid: Quiz Builder + Activity Rail */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Subject Picker */}
          <section className="card p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold tracking-tight">1. Choose Subject</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Select an engineering topic to practice</p>
              </div>
              <span className="pill">{SUBJECTS.length} topics</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {SUBJECTS.map((s) => {
                const active = subject === s.id;
                const subjectBest = subjectBestMap[s.id];
                const hasAttempts = typeof subjectBest === "number" && subjectBest >= 0;

                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSubject(s.id)}
                    className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                      active
                        ? "border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/35"
                        : "border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
                    }`}
                  >
                    <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-2xl text-white shadow-sm ${s.color}`}>
                      {s.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-bold">{s.name}</span>
                        <span
                          className={`shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                            hasAttempts
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {hasAttempts ? `Best ${subjectBest}%` : "3 levels"}
                        </span>
                      </div>
                      <span className="mt-0.5 block truncate text-xs text-slate-500 dark:text-slate-400">
                        {s.full}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Difficulty + Question Count */}
          <section className="card space-y-6 p-5 sm:p-6">
            <div>
              <h2 className="text-base font-extrabold tracking-tight">2. Difficulty</h2>
              <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">Pick the depth of questions</p>
              <div className="grid gap-3 sm:grid-cols-3">
                {DIFFICULTIES.map((d, idx) => {
                  const active = difficulty === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDifficulty(d.id)}
                      className={`rounded-2xl border p-3.5 text-left transition-all ${
                        active
                          ? "border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/35"
                          : "border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold">{d.label}</span>
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          Tier {idx + 1}
                        </span>
                      </div>
                      <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{d.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold tracking-tight">3. Number of Questions</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Shuffled randomly for each attempt</p>
                </div>
                <span className="pill">
                  {subject} · {activeDifficultyLabel}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                {presets.map((n) => {
                  const active = effectiveCount === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => selectPreset(n)}
                      className={`rounded-2xl border p-3 text-center transition-all ${
                        active
                          ? "border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/35"
                          : "border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
                      }`}
                    >
                      <span className="block text-xl font-extrabold">{n}</span>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Questions
                      </span>
                    </button>
                  );
                })}
                <label className="col-span-2 flex flex-col justify-center rounded-2xl border border-slate-200/80 bg-slate-50/70 p-2.5 text-center dark:border-slate-800 dark:bg-slate-800/40 sm:col-span-1">
                  <span className="mb-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Custom
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={availableCount}
                    value={customCount}
                    onChange={handleCustomChange}
                    onBlur={handleCustomBlur}
                    aria-label="Custom number of questions"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-sm font-bold outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
                  />
                </label>
              </div>
            </div>
          </section>

          {/* Launch Bar */}
          <section className="card flex flex-wrap items-center justify-between gap-4 p-5">
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                className="h-5 w-5 rounded accent-indigo-600"
                checked={timed}
                onChange={(e) => setTimed(e.target.checked)}
              />
              <span>
                <span className="block text-sm font-bold">Timed mode</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {SECONDS_PER_QUESTION}s per question · {formatDuration(effectiveCount * SECONDS_PER_QUESTION)} total
                </span>
              </span>
            </label>
            <button
              className="btn btn-primary px-6 py-3"
              disabled={busy}
              onClick={() => onStart({ subject, difficulty, count: effectiveCount, timed })}
            >
              {busy ? "Loading quiz…" : `Start ${effectiveCount}-question quiz →`}
            </button>
          </section>
        </div>

        {/* Right Rail Bento: Activity + Sahayak Prompt */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold tracking-tight">Recent Activity</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Saved in your database profile</p>
              </div>
              {history.length > 0 && (
                <button
                  onClick={onClear}
                  className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  Clear
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <div className="card-muted p-5 text-center">
                <div className="text-2xl">🎯</div>
                <p className="mt-2 text-sm font-semibold">No quizzes completed yet</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Start your first quiz to see scores, averages, and subject progress here.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {history.slice(0, 6).map((h, i) => {
                  const pct = h.total ? Math.round((h.score / h.total) * 100) : 0;
                  return (
                    <div
                      key={h.id ?? i}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/70 bg-slate-50/60 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold">{h.subject}</div>
                        <div className="text-xs capitalize text-slate-500 dark:text-slate-400">
                          {h.difficulty}
                          {h.timed ? " · timed" : ""} · {new Date(h.date).toLocaleDateString()}
                        </div>
                      </div>
                      <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-bold ${scoreBadgeClass(pct)}`}>
                        {h.score}/{h.total} · {pct}%
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card border-indigo-200/70 bg-gradient-to-br from-indigo-50/80 via-white to-blue-50/70 p-5 dark:border-indigo-900/60 dark:from-indigo-950/40 dark:via-slate-900 dark:to-blue-950/30">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-base text-white shadow-sm">
                🤖
              </span>
              <div>
                <h3 className="text-sm font-extrabold">Ask Sahayak</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Personalized study coach</p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Sahayak can review your dashboard stats, spot weak topics, and explain concepts using Prashnottari study notes.
            </p>
            {onAsk && (
              <button
                type="button"
                onClick={() => onAsk("Based on my dashboard and quiz history, how am I doing and what should I practice next?")}
                className="btn btn-ghost mt-3.5 w-full text-xs"
              >
                Analyze my progress →
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
