import { useEffect, useState } from "react";

const HIGHLIGHTS = [
  { icon: "📚", title: "4 Core CS Subjects", desc: "DAA, DBMS, MLT & Web Technology across 3 difficulty tiers." },
  { icon: "📊", title: "Personal Bento Analytics", desc: "Every attempt is saved to track mastery and best scores." },
  { icon: "🤖", title: "Sahayak RAG Assistant", desc: "Instant step-by-step explanations grounded in course notes & your history." },
];

const RESEND_COOLDOWN_SECONDS = 30;

export default function AuthScreen({
  busy,
  error,
  onClearError,
  onLogin,
  onConfirmLogin,
  onRegister,
  onConfirmRegister,
  onForgotPassword,
  onResetPassword,
}) {
  const [step, setStep] = useState("login"); // login | register | verify-login | verify-register | forgot-email | forgot-reset
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [devCode, setDevCode] = useState("");
  const [localError, setLocalError] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const clearNotices = () => {
    setLocalError("");
    setInfoMessage("");
    setDevCode("");
    onClearError?.();
  };

  const goToStep = (nextStep, { keepInfo = false } = {}) => {
    setStep(nextStep);
    setLocalError("");
    onClearError?.();
    if (!keepInfo) {
      setInfoMessage("");
      setDevCode("");
    }
    setCode("");
    if (nextStep === "forgot-email") {
      setNewPassword("");
      setConfirmPassword("");
    }
  };

  const enterCodeStep = (nextStep, res, fallbackEmail) => {
    setPendingEmail(res?.email || fallbackEmail);
    setInfoMessage(res?.message || "Verification code sent to your email.");
    setDevCode(res?.devCode || "");
    setCode("");
    setResendCooldown(RESEND_COOLDOWN_SECONDS);
    setStep(nextStep);
  };

  const handlePrimarySubmit = async (e) => {
    e.preventDefault();
    clearNotices();
    try {
      if (step === "register") {
        const res = await onRegister({ name, email, password });
        enterCodeStep("verify-register", res, email.trim().toLowerCase());
      } else if (step === "login") {
        const res = await onLogin({ email, password });
        enterCodeStep("verify-login", res, email.trim().toLowerCase());
      } else if (step === "verify-register") {
        await onConfirmRegister({ email: pendingEmail, code });
      } else if (step === "verify-login") {
        await onConfirmLogin({ email: pendingEmail, code });
      } else if (step === "forgot-email") {
        const res = await onForgotPassword({ email });
        enterCodeStep("forgot-reset", res, email.trim().toLowerCase());
      } else if (step === "forgot-reset") {
        if (newPassword !== confirmPassword) {
          setLocalError("Passwords do not match.");
          return;
        }
        const res = await onResetPassword({ email: pendingEmail, code, newPassword });
        setEmail(pendingEmail);
        setPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setCode("");
        setDevCode("");
        setInfoMessage(res?.message || "Password updated! You can now sign in.");
        setStep("login");
      }
    } catch {
      // Error state is handled by useAuth and rendered below.
    }
  };

  const handleResend = async () => {
    if (busy || resendCooldown > 0) return;
    clearNotices();
    try {
      if (step === "verify-register") {
        const res = await onRegister({ name, email: pendingEmail, password });
        enterCodeStep("verify-register", res, pendingEmail);
      } else if (step === "verify-login") {
        const res = await onLogin({ email: pendingEmail, password });
        enterCodeStep("verify-login", res, pendingEmail);
      } else if (step === "forgot-reset") {
        const res = await onForgotPassword({ email: pendingEmail });
        enterCodeStep("forgot-reset", res, pendingEmail);
      }
    } catch {
      // Error state is handled by useAuth.
    }
  };

  const isAuthTabsVisible = step === "login" || step === "register";
  const isCodeVerificationStep = step === "verify-login" || step === "verify-register";
  const displayedError = localError || error;

  const heading = {
    login: "Welcome back",
    register: "Create your account",
    "verify-login": "Verify your sign-in",
    "verify-register": "Verify your email",
    "forgot-email": "Forgot your password?",
    "forgot-reset": "Reset your password",
  }[step];

  const subtitle = {
    login: "Sign in to receive a verification code and access your dashboard.",
    register: "Sign up to receive an email verification code and save your progress.",
    "verify-login": `Enter the 6-digit code sent to ${pendingEmail} to sign in.`,
    "verify-register": `Enter the 6-digit code sent to ${pendingEmail} to finish creating your account.`,
    "forgot-email": "Enter the email you created your account with to receive a recovery code.",
    "forgot-reset": `Enter the 6-digit recovery code sent to ${pendingEmail} and choose a new password.`,
  }[step];

  const submitLabel = {
    login: busy ? "Sending code…" : "Continue with code →",
    register: busy ? "Sending code…" : "Send verification code →",
    "verify-login": busy ? "Verifying…" : "Verify & Sign in →",
    "verify-register": busy ? "Creating account…" : "Verify & Create account",
    "forgot-email": busy ? "Sending recovery code…" : "Send recovery code →",
    "forgot-reset": busy ? "Updating password…" : "Reset password",
  }[step];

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
          <h2 className="text-2xl font-extrabold tracking-tight">{heading}</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
        </div>

        {isAuthTabsVisible && (
          <div className="mb-6 grid grid-cols-2 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 dark:border-slate-700 dark:bg-slate-800/80">
            {[
              ["login", "Sign in"],
              ["register", "Create account"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => goToStep(id)}
                className={`rounded-lg py-2 text-sm font-semibold transition ${
                  step === id
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {infoMessage && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-300">
            <div>{infoMessage}</div>
            {devCode && (
              <div className="mt-1.5 flex items-center justify-between gap-2 rounded-lg bg-white/80 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:bg-slate-900/70 dark:text-slate-200">
                <span>
                  Dev code (SMTP not configured): <span className="font-mono text-sm tracking-widest text-indigo-600 dark:text-indigo-400">{devCode}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setCode(devCode)}
                  className="text-indigo-600 underline hover:text-indigo-500 dark:text-indigo-400"
                >
                  Fill
                </button>
              </div>
            )}
          </div>
        )}

        {displayedError && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-300">
            {displayedError}
          </div>
        )}

        <form onSubmit={handlePrimarySubmit} className="space-y-4">
          {step === "register" && (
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

          {(isAuthTabsVisible || step === "forgot-email") && (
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
          )}

          {isAuthTabsVisible && (
            <label className="block">
              <span className="mb-1.5 flex items-center justify-between text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <span>Password</span>
                {step === "login" && (
                  <button
                    type="button"
                    onClick={() => goToStep("forgot-email")}
                    className="font-semibold normal-case tracking-normal text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                  >
                    Forgot password?
                  </button>
                )}
              </span>
              <input
                type="password"
                required
                minLength={step === "register" ? 6 : 1}
                maxLength={128}
                autoComplete={step === "register" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={step === "register" ? "At least 6 characters" : "Enter your password"}
                className="input-field"
              />
            </label>
          )}

          {(isCodeVerificationStep || step === "forgot-reset") && (
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {step === "forgot-reset" ? "Recovery code" : "Verification code"}
              </span>
              <input
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                required
                maxLength={6}
                autoComplete="one-time-code"
                autoFocus
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="6-digit code"
                className="input-field text-center font-mono text-lg font-bold tracking-[0.35em]"
              />
            </label>
          )}

          {step === "forgot-reset" && (
            <>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  New password
                </span>
                <input
                  type="password"
                  required
                  minLength={6}
                  maxLength={128}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="input-field"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Confirm new password
                </span>
                <input
                  type="password"
                  required
                  minLength={6}
                  maxLength={128}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="input-field"
                />
              </label>
            </>
          )}

          <button type="submit" disabled={busy} className="btn btn-primary mt-2 w-full py-3">
            {submitLabel}
          </button>
        </form>

        {!isAuthTabsVisible && (
          <div className="mt-4 flex items-center justify-between gap-2 text-xs font-semibold">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                goToStep(
                  step === "verify-register"
                    ? "register"
                    : step === "forgot-reset"
                      ? "forgot-email"
                      : "login"
                )
              }
              className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              ← {step === "verify-register" ? "Edit details" : step === "forgot-reset" ? "Change email" : "Back to sign in"}
            </button>

            {(isCodeVerificationStep || step === "forgot-reset") && (
              <button
                type="button"
                disabled={busy || resendCooldown > 0}
                onClick={handleResend}
                className="text-indigo-600 hover:text-indigo-500 disabled:cursor-not-allowed disabled:text-slate-400 dark:text-indigo-400"
              >
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend code"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
