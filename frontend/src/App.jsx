import { useEffect, useState } from "react";
import Header from "./components/layout/Header.jsx";
import ErrorBanner from "./components/common/ErrorBanner.jsx";
import AuthScreen from "./components/auth/AuthScreen.jsx";
import SetupScreen from "./components/quiz/SetupScreen.jsx";
import QuizScreen from "./components/quiz/QuizScreen.jsx";
import ResultScreen from "./components/quiz/ResultScreen.jsx";
import ChatBot from "./components/chat/ChatBot.jsx";
import { getQuestions, getQuizMetadata, submitAnswers } from "./services/api.js";
import { useTheme } from "./hooks/useTheme.js";
import { useAuth } from "./hooks/useAuth.js";
import { useQuizHistory } from "./hooks/useQuizHistory.js";

export default function App() {
  const [screen, setScreen] = useState("setup");
  const { theme, toggleTheme } = useTheme();
  const {
    user,
    checking,
    authBusy,
    authError,
    clearAuthError,
    login,
    confirmLogin,
    register,
    confirmRegister,
    forgotPassword,
    confirmResetPassword,
    logout,
    clearSession,
  } = useAuth();
  const { history, recordAttempt, resetHistory } = useQuizHistory(user?.id, clearSession);
  const [questionCounts, setQuestionCounts] = useState(null);
  const [config, setConfig] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [outcome, setOutcome] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ask, setAsk] = useState(null);

  useEffect(() => {
    if (!user?.id) {
      setQuestionCounts(null);
      return;
    }

    let active = true;
    getQuizMetadata()
      .then((data) => {
        if (active) setQuestionCounts(data.counts || null);
      })
      .catch(() => {
        // Fallback defaults in SetupScreen remain usable if metadata fails.
      });

    return () => {
      active = false;
    };
  }, [user?.id]);

  const handleApiError = (err, fallbackMessage) => {
    if (err.status === 401) {
      clearSession();
      setScreen("setup");
      setOutcome(null);
      setError("");
      return;
    }
    setError(fallbackMessage || err.message);
  };

  const startQuiz = async (cfg) => {
    setBusy(true);
    setError("");
    try {
      const qs = await getQuestions(cfg.subject, cfg.difficulty, cfg.count);
      setConfig(cfg);
      setQuestions(qs);
      setScreen("quiz");
    } catch (e) {
      handleApiError(e, `${e.message} — is the backend running on port 5000?`);
    } finally {
      setBusy(false);
    }
  };

  const finishQuiz = async (selections, timeTaken) => {
    setBusy(true);
    setError("");
    try {
      const answers = questions.map((q) => ({ id: q.id, answer: selections[q.id] ?? null }));
      const res = await submitAnswers(answers, { timed: config.timed, timeTaken });
      setOutcome({ ...res, selections, timeTaken });
      if (res.attempt) {
        recordAttempt(res.attempt);
      }
      setScreen("result");
    } catch (e) {
      handleApiError(e);
    } finally {
      setBusy(false);
    }
  };

  const handleClearHistory = async () => {
    setError("");
    try {
      await resetHistory();
    } catch (e) {
      handleApiError(e);
    }
  };

  const handleLogout = async () => {
    await logout();
    setScreen("setup");
    setConfig(null);
    setQuestions([]);
    setOutcome(null);
    setError("");
  };

  const goHome = () => {
    setScreen("setup");
    setOutcome(null);
    setError("");
  };

  const askBot = (text) => setAsk({ text, id: Date.now() });

  return (
    <div className="min-h-screen">
      <Header
        theme={theme}
        onToggle={toggleTheme}
        onHome={user && screen !== "quiz" ? goHome : null}
        user={user}
        onLogout={handleLogout}
        authBusy={authBusy}
      />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {user && <ErrorBanner message={error} onDismiss={() => setError("")} />}
        {checking && (
          <div className="card mx-auto max-w-sm p-8 text-center text-sm font-medium text-slate-500 dark:text-slate-400">
            Checking your session…
          </div>
        )}
        {!checking && !user && (
          <AuthScreen
            busy={authBusy}
            error={authError}
            onClearError={clearAuthError}
            onLogin={login}
            onConfirmLogin={confirmLogin}
            onRegister={register}
            onConfirmRegister={confirmRegister}
            onForgotPassword={forgotPassword}
            onResetPassword={confirmResetPassword}
          />
        )}
        {!checking && user && screen === "setup" && (
          <SetupScreen
            busy={busy}
            userName={user.name}
            history={history}
            questionCounts={questionCounts}
            onStart={startQuiz}
            onClear={handleClearHistory}
            onAsk={askBot}
          />
        )}
        {!checking && user && screen === "quiz" && (
          <QuizScreen questions={questions} config={config} busy={busy} onFinish={finishQuiz} onAsk={askBot} onExit={goHome} />
        )}
        {!checking && user && screen === "result" && outcome && (
          <ResultScreen outcome={outcome} questions={questions} config={config} onRetry={() => startQuiz(config)} onHome={goHome} onAsk={askBot} />
        )}
      </main>
      {user && <ChatBot key={user.id} ask={ask} />}
    </div>
  );
}
