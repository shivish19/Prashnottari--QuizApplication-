export default function ErrorBanner({ message, onDismiss }) {
  if (!message) return null;

  return (
    <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-sm text-rose-700 shadow-sm dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-300">
      <div className="flex items-center gap-2">
        <span>⚠️</span>
        <span>{message}</span>
      </div>
      <button className="rounded-lg px-2 py-1 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-900/50" onClick={onDismiss}>
        Dismiss
      </button>
    </div>
  );
}
