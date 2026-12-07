import { useCallback, useEffect, useRef, useState } from "react";
import { LETTERS, SECONDS_PER_QUESTION } from "../../constants/quiz.js";
import { formatClock } from "../../utils/format.js";
import ConfirmModal from "./ConfirmModal.jsx";

export default function QuizScreen({ questions, config, busy, onFinish, onAsk, onExit }) {
  const [idx, setIdx] = useState(0);
  const [sel, setSel] = useState({});
  const [flags, setFlags] = useState(new Set());
  const [confirm, setConfirm] = useState(null); // "submit" | "exit"
  const total = questions.length * SECONDS_PER_QUESTION;
  const [left, setLeft] = useState(total);
  const [elapsed, setElapsed] = useState(0);
  const finished = useRef(false);

  const q = questions[idx];
  const answered = Object.keys(sel).length;

  const submit = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    onFinish(sel, elapsed);
  }, [sel, elapsed, onFinish]);

  useEffect(() => {
    const t = setInterval(() => {
      setElapsed((e) => e + 1);
      if (config.timed) setLeft((l) => l - 1);
    }, 1000);
    return () => clearInterval(t);
  }, [config.timed]);

  useEffect(() => { if (config.timed && left <= 0) submit(); }, [left, config.timed, submit]);

  const pick = (i) => setSel((s) => ({ ...s, [q.id]: i }));
  const clear = () => setSel((s) => { const n = { ...s }; delete n[q.id]; return n; });
  const flag = () => setFlags((f) => { const n = new Set(f); n.has(q.id) ? n.delete(q.id) : n.add(q.id); return n; });

  useEffect(() => {
    const onKey = (e) => {
      if (confirm || ["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
      if (["1", "2", "3", "4"].includes(e.key) && Number(e.key) <= q.options.length) pick(Number(e.key) - 1);
      else if (e.key === "ArrowRight") setIdx((i) => Math.min(i + 1, questions.length - 1));
      else if (e.key === "ArrowLeft") setIdx((i) => Math.max(i - 1, 0));
      else if (e.key.toLowerCase() === "f") flag();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const askText = `Find a solution for this ${config.subject} quiz question and explain it step by step:\n${q.question}\nOptions:\n${q.options.map((o, i) => `${LETTERS[i]}. ${o}`).join("\n")}`;
  const status = (qq) =>
    flags.has(qq.id)
      ? "bg-amber-400 text-white shadow-sm"
      : sel[qq.id] !== undefined
        ? "bg-indigo-600 text-white shadow-sm"
        : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700";

  return (
    <div className="pop grid gap-6 lg:grid-cols-[1fr_270px]">
      <div className="space-y-4">
        {/* Progress Header Card */}
        <div className="card p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="pill border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/70 dark:text-indigo-300">
                {config.subject}
              </span>
              <span className="pill capitalize">{config.difficulty}</span>
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                Question {idx + 1} of {questions.length}
              </span>
            </div>
            <span
              className={`rounded-full border px-3 py-1 font-mono text-xs font-bold ${
                config.timed && left <= 15
                  ? "border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300"
                  : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              }`}
            >
              ⏱ {config.timed ? formatClock(Math.max(left, 0)) : formatClock(elapsed)}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-blue-600 transition-all duration-300"
              style={{ width: `${(answered / questions.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Question Card */}
        <div className="card p-6 sm:p-7" key={q.id}>
          <div className="flex items-start justify-between gap-4">
            <h2 className="pop text-lg font-extrabold leading-snug tracking-tight sm:text-xl">
              {q.question}
            </h2>
            <button
              onClick={flag}
              className={`btn btn-ghost shrink-0 px-3 py-1.5 text-xs ${
                flags.has(q.id) ? "!border-amber-400 !bg-amber-50 text-amber-700 dark:!bg-amber-950/50 dark:text-amber-300" : ""
              }`}
            >
              🚩 {flags.has(q.id) ? "Flagged" : "Flag"}
            </button>
          </div>

          <div className="mt-6 space-y-3">
            {q.options.map((o, i) => {
              const selected = sel[q.id] === i;
              return (
                <button
                  key={i}
                  onClick={() => pick(i)}
                  className={`flex w-full items-center gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                    selected
                      ? "border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/50"
                      : "border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
                  }`}
                >
                  <span
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl text-xs font-extrabold transition ${
                      selected
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {LETTERS[i]}
                  </span>
                  <span className="text-sm font-medium sm:text-base">{o}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>
                ← Prev
              </button>
              <button className="btn btn-ghost" disabled={idx === questions.length - 1} onClick={() => setIdx(idx + 1)}>
                Next →
              </button>
              {sel[q.id] !== undefined && (
                <button className="btn btn-ghost" onClick={clear}>
                  Clear
                </button>
              )}
            </div>
            <button className="btn btn-ghost text-indigo-600 dark:text-indigo-400" onClick={() => onAsk(askText)}>
              💡 Ask Sahayak for a solution
            </button>
          </div>

          <p className="mt-4 text-xs text-slate-400 dark:text-slate-500">
            Shortcuts: 1–4 choose · ← → navigate · F flag
          </p>
        </div>
      </div>

      {/* Right Navigator Bento Panel */}
      <aside className="card h-fit p-5 lg:sticky lg:top-20">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-extrabold tracking-tight">Navigator</h3>
          <span className="pill">{answered}/{questions.length} done</span>
        </div>
        <div className="grid grid-cols-5 gap-2">
          {questions.map((qq, i) => (
            <button
              key={qq.id}
              onClick={() => setIdx(i)}
              className={`h-9 rounded-xl text-xs font-bold transition ${status(qq)} ${
                i === idx ? "ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-slate-900" : ""
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-50 p-2.5 text-[11px] font-medium text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
          <div className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />Done</div>
          <div className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-400" />Flag</div>
          <div className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />Open</div>
        </div>

        <button className="btn btn-primary mt-4 w-full py-2.5" disabled={busy} onClick={() => setConfirm("submit")}>
          Submit quiz
        </button>
        <button className="btn btn-ghost mt-2 w-full" onClick={() => setConfirm("exit")}>
          Quit
        </button>
      </aside>

      {confirm && (
        <ConfirmModal
          title={confirm === "submit" ? "Submit quiz?" : "Quit this quiz?"}
          description={
            confirm === "submit"
              ? `You answered ${answered} of ${questions.length}${flags.size ? ` and flagged ${flags.size}` : ""}. Unanswered questions count as skipped.`
              : "Your progress in this attempt will be lost."
          }
          confirmLabel={confirm === "submit" ? "Submit" : "Quit"}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            setConfirm(null);
            confirm === "submit" ? submit() : onExit();
          }}
        />
      )}
    </div>
  );
}
