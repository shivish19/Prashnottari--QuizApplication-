# Prashnottari — Project & Architecture Guide (`mind.md`)

**Prashnottari** is a full-stack computer science quiz and study platform covering **DAA** (Design & Analysis of Algorithms), **DBMS** (Database Management Systems), **MLT** (Machine Learning Techniques), and **Web Technology**. It features user authentication, SQLite-backed persistence, randomized configurable quizzes across a 240-question bank, a Modern SaaS Bento UI (light mode by default with dark-mode toggle), and **Sahayak**, an AI study assistant powered by local Retrieval-Augmented Generation (RAG), live user dashboard/history awareness, and Gemini with Google Search grounding.

---

## 1. Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 5, Tailwind CSS 3 (`darkMode: "class"`), `Plus Jakarta Sans` & `JetBrains Mono` |
| **Backend** | Node.js (v24+, built-in `node:sqlite` and `node:crypto`), Express 4, `cors`, `dotenv` |
| **Database** | SQLite (`DatabaseSync`, WAL mode, foreign keys enabled) stored at `backend/data/prashnottari.db` |
| **AI / RAG** | Custom BM25 + bigram + subject-hint retriever (`ragService.js`) + Google Gemini `generateContent` API with Search grounding |

---

## 2. High-Level System Architecture

```mermaid
flowchart LR
  User["Browser (React + Vite UI)"] -->|"/api/* (cookies included)"| Proxy["Vite Dev Proxy (:5173 -> :5000)"]
  Proxy --> Express["Express App (backend/src/app.js)"]

  Express --> AuthMW["requireAuth & Rate Limiter"]
  AuthMW --> AuthCtrl["authController / authService"]
  AuthMW --> QuizCtrl["quizController / quizService"]
  AuthMW --> ChatCtrl["chatController / chatService"]

  AuthCtrl --> SQLite[("SQLite DB\nusers · sessions · quiz_attempts")]
  QuizCtrl --> SQLite
  QuizCtrl --> QBank["Question Bank (240 Qs)"]

  ChatCtrl --> RAG["ragService (BM25 Index)"]
  RAG --> KB["STUDY_NOTES + Q&A Corpus"]
  ChatCtrl --> Dash["getUserDashboardSummary()"]
  Dash --> SQLite
  ChatCtrl --> Gemini["Gemini API + Google Search Grounding"]
```

### Architectural Principles
1. **Layered Backend (`routes -> middleware -> controllers -> services -> db/data`)**: HTTP parsing and status codes live in controllers; business logic, grading, cryptographic auth, RAG retrieval, and SQL statements live in services.
2. **Server-Side Integrity**: Correct answers and explanations are stripped (`getQuestions`) before questions ever leave the server. Grading (`gradeAndRecordAttempt`) always happens server-side against the answer key and writes the result directly to SQLite.
3. **Zero External DB / Zero Heavy Auth Dependencies**: Uses Node's built-in `node:sqlite` (`DatabaseSync`) and `node:crypto` (`scryptSync`, `randomBytes`, `createHash`, `timingSafeEqual`), keeping deployment and local setup self-contained.

---

## 3. Directory & Module Map

```text
quiz-app 2/
├── README.md
├── mind.md
├── backend/
│   ├── .env                         # PORT, GEMINI_API_KEY, GEMINI_MODEL, optional DB_PATH
│   ├── package.json                 # "main": "src/server.js"
│   ├── data/
│   │   └── prashnottari.db          # Auto-created SQLite database (+ -wal / -shm)
│   └── src/
│       ├── server.js                # Boots HTTP server on env.port
│       ├── app.js                   # Express setup: trust proxy, CORS (credentials), JSON limit, routes, error handlers
│       ├── config/
│       │   └── env.js               # Loads .env; exports port, corsOrigin, dbPath, sessionTtlDays, Gemini config
│       ├── db/
│       │   └── database.js          # Initializes DatabaseSync, WAL mode, foreign keys, and SQL schema
│       ├── data/
│       │   ├── questions.js         # 240 curated MCQs (4 subjects × 3 difficulties × 20 questions)
│       │   └── knowledgeBase.js     # 16 structured textbook-style STUDY_NOTES across all 4 subjects
│       ├── middleware/
│       │   ├── authMiddleware.js    # Cookie / Bearer token extraction + requireAuth guard
│       │   ├── rateLimiter.js       # In-memory per-IP sliding-window rate limiter
│       │   └── errorHandler.js      # 404 notFoundHandler and centralized errorHandler
│       ├── routes/
│       │   ├── index.js             # /health + mounts authRoutes, quizRoutes, chatRoutes under /api
│       │   ├── authRoutes.js        # /api/auth/* routes with authLimiter
│       │   ├── quizRoutes.js        # Protected /api/subjects, /api/questions, /api/submit, /api/attempts
│       │   └── chatRoutes.js        # Protected /api/chat with chatLimiter
│       ├── controllers/
│       │   ├── authController.js    # Cookie management + register/login/logout/me handlers
│       │   ├── quizController.js    # Metadata, validated count query, submit, list/clear attempts
│       │   └── chatController.js    # Validates message and passes req.user to chatService
│       └── services/
│           ├── authService.js       # Validation, scrypt password hashing, SHA-256 session tokens
│           ├── quizService.js       # Shuffling, sampling, grading, SQLite attempts & dashboard summary
│           ├── ragService.js        # Startup BM25 + bigram index over STUDY_NOTES & QUESTIONS
│           └── chatService.js       # Sahayak prompt assembly (RAG + Dashboard + Gemini + Search fallback)
└── frontend/
    ├── index.html                   # Entry HTML + Plus Jakarta Sans / JetBrains Mono fonts
    ├── vite.config.js               # Dev server (:5173) with /api proxy to :5000
    ├── tailwind.config.cjs          # Class-based dark mode ("dark")
    └── src/
        ├── main.jsx                 # React root mount + styles/index.css
        ├── App.jsx                  # Root orchestrator (auth gate, screen state, metadata, history, Sahayak)
        ├── styles/
        │   └── index.css            # Modern SaaS Bento utility classes (.card, .pill, .btn, .input-field, mesh bg)
        ├── constants/
        │   └── quiz.js              # SUBJECTS, DIFFICULTIES, SECONDS_PER_QUESTION, QUESTION_COUNT_OPTIONS
        ├── services/
        │   └── api.js               # Fetch wrapper (credentials: "include"), ApiError, all REST helpers
        ├── hooks/
        │   ├── useAuth.js           # Session check (/api/auth/me), login, register, logout, clearSession
        │   ├── useQuizHistory.js    # Syncs user attempts with /api/attempts
        │   └── useTheme.js          # Syncs light/dark theme class + colorScheme
        ├── utils/
        │   ├── format.js            # formatClock (MM:SS) and formatDuration (Xm Ys)
        │   └── storage.js           # localStorage theme persistence (defaults to "light")
        └── components/
            ├── auth/AuthScreen.jsx          # Split Bento login/signup screen
            ├── layout/Header.jsx            # Frosted glass header, user badge, sign-out & theme toggle
            ├── common/ErrorBanner.jsx       # Dismissible error alert
            ├── quiz/SetupScreen.jsx         # Bento dashboard: KPI tiles, quiz builder, recent activity, Sahayak CTA
            ├── quiz/QuizScreen.jsx          # Active quiz runner, keyboard shortcuts, timer, navigator panel
            ├── quiz/ResultScreen.jsx        # Score ring, breakdown tiles, filtered answer review, Sahayak explain
            ├── quiz/ConfirmModal.jsx        # Submit / Quit confirmation modal
            └── chat/ChatBot.jsx             # Sahayak floating assistant with RAG & Dashboard reference chips
```

---

## 4. Database Schema (SQLite)

Defined in `backend/src/db/database.js` using `PRAGMA foreign_keys = ON;` and `PRAGMA journal_mode = WAL;`:

```mermaid
erDiagram
  users ||--o{ sessions : "owns"
  users ||--o{ quiz_attempts : "records"

  users {
    INTEGER id PK
    TEXT name
    TEXT email UK "COLLATE NOCASE"
    TEXT password_hash
    TEXT created_at
  }

  sessions {
    TEXT token_hash PK "SHA-256 of opaque token"
    INTEGER user_id FK "CASCADE DELETE"
    TEXT expires_at
    TEXT created_at
  }

  quiz_attempts {
    INTEGER id PK
    INTEGER user_id FK "CASCADE DELETE"
    TEXT subject
    TEXT difficulty
    INTEGER score
    INTEGER total
    INTEGER timed "0 or 1"
    INTEGER time_taken "seconds"
    TEXT created_at
  }
```

### Indexes
- `idx_sessions_user_id` on `sessions(user_id)`
- `idx_quiz_attempts_user_created` on `quiz_attempts(user_id, created_at DESC, id DESC)`

---

## 5. Authentication & Security Flow

1. **Password Storage**: `hashPassword()` generates a 16-byte random hex salt and computes a 64-byte `crypto.scryptSync` key (`salt:derivedHex`). Verification (`verifyPassword`) uses `crypto.timingSafeEqual` to prevent timing attacks.
2. **Session Tokens**: `createSession()` generates a 32-byte `base64url` random token, deletes expired sessions, and stores only the **SHA-256 hash** (`token_hash`) in `sessions` with an expiration (`SESSION_TTL_DAYS`, default 7 days).
3. **Cookies & Transport**: `authController.js` issues an `HttpOnly`, `SameSite=Lax` cookie (`qm_session`, `Secure` in production). `extractSessionToken()` also supports `Authorization: Bearer <token>` headers.
4. **Route Protection**: All `/api/subjects`, `/api/questions`, `/api/submit`, `/api/attempts`, `/api/chat`, and `/api/auth/me` routes run behind `requireAuth`. Unauthenticated or expired requests return `401`, which the frontend (`ApiError`) intercepts to reset cleanly back to `AuthScreen`.
5. **Rate Limiting**: `createRateLimiter` applies a 20 req/min per-IP window to `/api/auth/register`, `/api/auth/login`, and `/api/chat`.

---

## 6. Quiz Engine & Question Selection Flow

1. **Question Bank (`backend/src/data/questions.js`)**: Contains **240 questions** (20 questions × 3 difficulties × 4 subjects). Each entry compiles into `{ id, subject, difficulty, question, options, answer, explanation }`.
2. **Metadata (`GET /api/subjects`)**: `getMetadata()` dynamically computes exact per-subject and per-difficulty counts (`counts`), which `SetupScreen` uses to render available counts and presets (`5`, `10`, `15`, `20`, or custom `1–availableCount`).
3. **Shuffling & Sampling (`GET /api/questions`)**:
   - Filters the pool by `subject` and `difficulty`.
   - Always runs a **Fisher–Yates shuffle** (`shuffle(pool)`) on every quiz start or retry.
   - Slices up to `count` (if provided and validated as a positive integer) and strips `answer` and `explanation` before responding.
4. **Grading & Persistence (`POST /api/submit`)**:
   - `gradeAndRecordAttempt()` grades submitted answers against `questionsById`, derives `subject` and `difficulty` directly from the matched questions, inserts the row into `quiz_attempts`, and returns `{ score, total, results, attempt }`.

---

## 7. Sahayak AI Assistant (RAG + Dashboard Context + Gemini)

```mermaid
sequenceDiagram
  actor Student
  participant UI as ChatBot.jsx (Sahayak)
  participant Ctrl as chatController.js
  participant RAG as ragService.js
  participant Quiz as quizService.js
  participant LLM as Gemini API

  Student->>UI: Asks concept question or dashboard query
  UI->>Ctrl: POST /api/chat { message, history }
  Ctrl->>RAG: retrieveKnowledge(query, topK=5)
  RAG-->>Ctrl: Top BM25 + bigram chunks (STUDY_NOTES + QUESTIONS)
  Ctrl->>Quiz: getUserDashboardSummary(user.id)
  Quiz-->>Ctrl: KPIs, subjectStats, difficultyStats, recentAttempts
  Ctrl->>LLM: systemInstruction (Sahayak + Dashboard) + RAG Context + History + Question
  LLM-->>Ctrl: Answer + optional Google Search groundingMetadata
  Ctrl-->>UI: { reply, references (📊 Dashboard / 📚 KB), sources (Web) }
```

### How Sahayak Works
1. **Local RAG Corpus (`ragService.js`)**:
   - At startup, builds an in-memory BM25 index (`K1 = 1.5`, `B = 0.75`) combining the 16 `STUDY_NOTES` in `knowledgeBase.js` and all 240 `QUESTIONS` + explanations.
   - Normalizes special tokens (`c++`, `b+`, `===`), removes stopwords, computes term frequencies and bigrams, applies a phrase overlap bonus (`+1.6` per matching bigram), weights study notes (`1.15x`), and boosts chunks matching detected subject keywords (`1.15x`).
   - Short follow-up messages (`<= 80` chars) combine with the previous user turn so follow-ups like *"give an example"* still retrieve the right topic.
   - Threshold filtering (`minScore = 1.2`) prevents noisy retrieval on casual greetings.
2. **Live Dashboard & Quiz History Context**:
   - `getUserDashboardSummary(user.id)` aggregates the signed-in user's `quiz_attempts` from SQLite: total quizzes, best %, average %, per-subject stats, unattempted subjects, per-difficulty stats, and up to 15 recent attempts.
   - `chatService.js` injects `[USER DASHBOARD & QUIZ HISTORY]` into Sahayak's `systemInstruction` so every answer is personalized and isolated to the authenticated user.
   - When the query matches dashboard/progress/history/recommendation patterns (`DASHBOARD_QUERY_RE`), a `📊 Dashboard: Your Quiz History & Stats` reference chip is included alongside `📚` knowledge-base reference chips.
3. **Graceful Gemini Fallbacks**:
   - Sends `tools: [{ google_search: {} }]` when `ENABLE_SEARCH !== "false"`.
   - If search grounding returns an error, disables search grounding and retries standard generation.
   - If the primary `GEMINI_MODEL` returns `429` or `503` and `GEMINI_FALLBACK_MODEL` differs, automatically retries with the fallback model.

---

## 8. API Reference

| Method & Path | Auth | Rate Limited | Purpose |
| :--- | :---: | :---: | :--- |
| `GET /health` | No | No | Health check (`{ ok: true }`) |
| `POST /api/auth/register` | No | Yes | Create user, hash password, set `qm_session` cookie |
| `POST /api/auth/login` | No | Yes | Verify credentials, create session, set `qm_session` cookie |
| `POST /api/auth/logout` | No | No | Revoke session token and clear cookie |
| `GET /api/auth/me` | Yes | No | Return current authenticated `{ user }` |
| `GET /api/subjects` | Yes | No | Return `{ subjects, difficulties, counts }` |
| `GET /api/questions` | Yes | No | Return shuffled questions (`?subject=...&difficulty=...&count=...`) without answers |
| `POST /api/submit` | Yes | No | Grade answers, save attempt to SQLite, return `{ score, total, results, attempt }` |
| `GET /api/attempts` | Yes | No | Return user's saved quiz attempts (newest first, max 50) |
| `DELETE /api/attempts` | Yes | No | Delete all saved quiz attempts for the signed-in user |
| `POST /api/chat` | Yes | Yes | Invoke Sahayak (RAG + user dashboard summary + Gemini) |

---

## 9. Frontend State & UI Architecture

- **Theme Management (`useTheme.js` + `storage.js`)**: Always defaults to **light mode** (`"light"`) unless the user explicitly toggles to dark mode (`"dark"`), stored under `quiz_theme` in `localStorage`.
- **Root Orchestration (`App.jsx`)**:
  - `useAuth()` verifies the session on mount via `/api/auth/me`.
  - Unauthenticated users see `AuthScreen` (split Bento login/signup).
  - Authenticated users enter the main flow (`setup` -> `quiz` -> `result`) with `<ChatBot key={user.id} ask={ask} />` mounted across screens so chat state is isolated per user.
  - Any `401` API response triggers `clearSession()`, returning the user cleanly to `AuthScreen`.
- **Modern SaaS Bento Styling (`styles/index.css`)**:
  - Cloud-gray `#F6F8FC` background with subtle cobalt/indigo radial highlights (`dark:bg-slate-950` in dark mode), elevated `.card` containers, frosted glass `Header`, color-coded score pills, sticky quiz navigator, and SVG `ScoreRing`.

---

## 10. Configuration & Local Development

### Environment Variables (`backend/.env`)
- `PORT` — Backend port (default: `5000`)
- `FRONTEND_URL` — Allowed CORS origin (default: `*`, reflected when `credentials: true`)
- `DB_PATH` — Custom SQLite file path (default: `backend/data/prashnottari.db`)
- `SESSION_TTL_DAYS` — Session cookie lifetime in days (default: `7`)
- `GEMINI_API_KEY` — Google AI Studio API key (required for Sahayak)
- `GEMINI_MODEL` — Primary Gemini model (default: `gemini-3.5-flash-lite`)
- `GEMINI_FALLBACK_MODEL` — Fallback Gemini model on `429`/`503` (default: `gemini-3.5-flash-lite`)
- `ENABLE_SEARCH` — Set to `"false"` to disable Google Search grounding

### Running Locally
1. **Backend** (requires Node.js 22.5+ / 24 for `node:sqlite`):
   ```bash
   cd backend
   npm install
   npm run dev
   ```
2. **Frontend**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open `http://localhost:5173` (Vite proxies `/api/*` to `http://localhost:5000`).
