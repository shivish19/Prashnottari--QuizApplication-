import { useEffect, useRef, useState } from "react";
import { sendChat } from "../../services/api.js";

const WELCOME = {
  role: "assistant",
  text: "Hi! I'm Sahayak, your RAG-powered study assistant. Ask me anything about DAA, DBMS, MLT, Web Technology, or your quiz dashboard and history — I'll give clear, personalized answers.",
  sources: [],
  references: [],
};

export default function ChatBot({ ask }) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const msgsRef = useRef(msgs);
  const bottom = useRef(null);
  msgsRef.current = msgs;

  const send = async (text) => {
    const t = text.trim();
    if (!t || loading) return;
    const history = msgsRef.current.filter((m) => m !== WELCOME).map((m) => ({ role: m.role, text: m.text }));
    setMsgs((m) => [...m, { role: "user", text: t }]);
    setInput("");
    setLoading(true);
    try {
      const { reply, sources, references } = await sendChat(t, history);
      setMsgs((m) => [...m, { role: "assistant", text: reply, sources, references }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "assistant", text: `⚠️ ${e.message}`, sources: [], references: [] }]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (ask) {
      setOpen(true);
      send(ask.text);
    }
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [ask?.id]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, loading, open]);

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Open Sahayak"
          title="Chat with Sahayak"
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/30 transition hover:-translate-y-0.5 hover:from-indigo-500 hover:to-blue-500"
        >
          <span className="text-lg">💬</span>
          <span>Ask Sahayak</span>
        </button>
      )}
      {open && (
        <div className="card pop fixed bottom-5 right-5 z-40 flex h-[34rem] max-h-[85vh] w-[24rem] max-w-[calc(100vw-2rem)] flex-col overflow-hidden shadow-2xl">
          <div className="flex items-center justify-between bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-white/15 text-sm">🤖</span>
              <div>
                <div className="flex items-center gap-1.5 text-sm font-extrabold leading-tight">
                  <span>Sahayak</span>
                  <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide">
                    RAG
                  </span>
                </div>
                <div className="text-[11px] text-indigo-100">Notes + Dashboard Aware</div>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close Sahayak"
              className="grid h-7 w-7 place-items-center rounded-lg text-white/80 hover:bg-white/15 hover:text-white"
            >
              ✕
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/50 p-3.5 dark:bg-slate-950/30">
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "text-right" : ""}>
                <div
                  className={`inline-block max-w-[90%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-left text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-sm"
                      : "border border-slate-200/80 bg-white text-slate-800 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                  }`}
                >
                  {m.text}
                </div>
                {m.references?.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1 text-[11px]">
                    {m.references.map((ref) => (
                      <span
                        key={ref.id}
                        title={ref.title}
                        className="inline-block max-w-full truncate rounded-lg border border-indigo-200/80 bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700 dark:border-indigo-900/70 dark:bg-indigo-950/60 dark:text-indigo-300"
                      >
                        {ref.kind === "dashboard" ? "📊" : "📚"} {ref.subject}: {ref.title}
                      </span>
                    ))}
                  </div>
                )}
                {m.sources?.length > 0 && (
                  <div className="mt-1.5 space-y-0.5 text-xs">
                    <div className="font-medium text-slate-500">Web sources:</div>
                    {m.sources.map((s) => (
                      <a
                        key={s.url}
                        href={s.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block truncate text-indigo-600 underline dark:text-indigo-400"
                      >
                        {s.title}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && <div className="text-xs font-medium text-slate-500">Sahayak is thinking…</div>}
            <div ref={bottom} />
          </div>

          <div className="flex gap-2 border-t border-slate-200/80 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send(input)}
              placeholder="Ask Sahayak anything…"
              className="input-field py-2"
            />
            <button className="btn btn-primary shrink-0 px-4" disabled={loading || !input.trim()} onClick={() => send(input)}>
              Send
            </button>
          </div>
        </div>
      )}
    </>
  );
}
