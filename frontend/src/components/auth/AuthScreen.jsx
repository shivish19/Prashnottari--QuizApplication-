import { useState } from "react";

const HIGHLIGHTS = [
  { icon: "📚", title: "240 Curated Questions", desc: "DAA, DBMS, MLT & Web Technology across 3 difficulty tiers." },
  { icon: "📊", title: "Personal Bento Analytics", desc: "Every attempt is saved to track mastery and best scores." },
  { icon: "🤖", title: "Sahayak RAG Assistant", desc: "Instant step-by-step explanations grounded in course notes & your history." },
];

export default function AuthScreen({ busy, error, onClearError, onLogin, onRegister }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const isRegister = mode === "register";

  const switchMode = (nextMode) => {
    setMode(nextMode);
    onClearError?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isRegister) {
        await onRegister({ name, email, password });
      } else {
        await onLogin({ email, password });
      }
    } catch {
      // Error state is handled by useAuth and rendered below.
    }
  };

  return (
    <div className="pop mx-auto grid max-w-4xl gap-6 py-6 lg:grid-cols-[1.05fr_1fr] lg:items-stretch lg:py-10">
      <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-blue-600 to-indigo-700 p-7 text-white shadow-xl shadow-indigo-600/20 sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-10 h-48 w-48 rounded-full bg-sky-300/15 blur-2xl" />

        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
            ✨ Engineering Quiz Studio
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Master core CS subjects, faster.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-indigo-100">
            Practice randomized quizzes, monitor your progress on a clean dashboard, and learn with Sahayak.
          </p>
        </div>

        <div className="relative mt-8 space-y-3">
          {HIGHLIGHTS.map((item) => (
            <div
              key={item.title}
              className="flex items-start gap-3 rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/15 text-lg">
                {item.icon}
              </span>
              <div>
                <div className="text-sm font-bold">{item.title}</div>
                <div className="text-xs text-indigo-100/90">{item.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card flex flex-col justify-center p-6 sm:p-8">
        <div className="mb-6">
          <h2 className="text-2xl font-extrabold tracking-tight">
            {isRegister ? "Create your account" : "Welcome back"}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isRegister
              ? "Sign up to save your quiz scores and unlock Sahayak."
              : "Sign in to access your dashboard and start a quiz."}
          </p>
        </div>

        <div className="mb-6 grid grid-cols-2 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 dark:border-slate-700 dark:bg-slate-800/80">
          {[
            ["login", "Sign in"],
            ["register", "Create account"],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => switchMode(id)}
              className={`rounded-lg py-2 text-sm font-semibold transition ${
                mode === id
                  ? "bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Full name
              </span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={60}
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Sharma"
                className="input-field"
              />
            </label>
          )}

          <label className="block">
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Email
            </span>
            <input
              type="email"
              required
              maxLength={120}
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Password
            </span>
            <input
              type="password"
              required
              minLength={isRegister ? 6 : 1}
              maxLength={128}
              autoComplete={isRegister ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isRegister ? "At least 6 characters" : "Enter your password"}
              className="input-field"
            />
          </label>

          <button type="submit" disabled={busy} className="btn btn-primary mt-2 w-full py-3">
            {busy
              ? isRegister
                ? "Creating account…"
                : "Signing in…"
              : isRegister
                ? "Create account"
                : "Sign in →"}
          </button>
        </form>
      </div>
    </div>
  );
}
