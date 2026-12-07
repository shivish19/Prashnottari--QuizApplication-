export default function Header({ theme, onToggle, onHome, user, onLogout, authBusy }) {
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "U";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/75 bg-white/75 backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-900/75">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          onClick={onHome || undefined}
          className={`flex items-center gap-2.5 text-left ${onHome ? "cursor-pointer" : "cursor-default"}`}
        >
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-base font-extrabold text-white shadow-sm shadow-indigo-500/30">
            P
          </span>
          <span className="leading-tight">
            <span className="block text-base font-extrabold tracking-tight">Prashnottari</span>
            <span className="hidden text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:block">
              CS Practice · Powered by Sahayak
            </span>
          </span>
        </button>

        <div className="flex items-center gap-2">
          {user && (
            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-2 rounded-full border border-slate-200/80 bg-slate-50/90 py-1 pl-1.5 pr-3 dark:border-slate-700 dark:bg-slate-800/80 sm:flex">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                  {initial}
                </span>
                <span className="max-w-[140px] truncate text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {user.name}
                </span>
              </div>
              <button className="btn btn-ghost px-3 py-1.5 text-xs" onClick={onLogout} disabled={authBusy}>
                Sign out
              </button>
            </div>
          )}
          <button
            className="btn btn-ghost px-3 py-1.5 text-xs"
            onClick={onToggle}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
          </button>
        </div>
      </div>
    </header>
  );
}
