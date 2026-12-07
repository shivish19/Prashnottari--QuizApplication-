import { QUESTIONS, SUBJECTS } from "../data/questions.js";
import { STUDY_NOTES } from "../data/knowledgeBase.js";

const LETTERS = ["A", "B", "C", "D"];

const STOPWORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "by", "can", "do", "does",
  "for", "from", "how", "i", "if", "in", "into", "is", "it", "its", "me",
  "of", "on", "or", "that", "the", "their", "these", "this", "to", "us",
  "what", "when", "where", "which", "who", "why", "will", "with", "you",
  "your", "find", "solution", "question", "explain", "step", "options",
]);

function normalizeText(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/c\+\+/g, "cpp")
    .replace(/b\+/g, "bplus")
    .replace(/===/g, " strict_equals ")
    .replace(/[^a-z0-9_]+/g, " ")
    .trim();
}

function tokenize(text) {
  return normalizeText(text)
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

function buildBigrams(tokens) {
  const bigrams = new Set();
  for (let i = 0; i < tokens.length - 1; i++) {
    bigrams.add(`${tokens[i]}_${tokens[i + 1]}`);
  }
  return bigrams;
}

function termFrequencies(tokens) {
  const tf = new Map();
  for (const token of tokens) {
    tf.set(token, (tf.get(token) || 0) + 1);
  }
  return tf;
}

// Build unified RAG corpus combining textbook study notes + indexed quiz Q&A explanations.
const CORPUS = [
  ...STUDY_NOTES.map((note) => ({
    id: note.id,
    kind: "note",
    subject: note.subject,
    title: note.title,
    text: note.content,
    searchText: `${note.subject} ${note.title} ${note.title} ${note.tags.join(" ")} ${note.content}`,
  })),
  ...QUESTIONS.map((q) => {
    const answerText = q.options[q.answer];
    const formattedOptions = q.options.map((opt, i) => `${LETTERS[i]}. ${opt}`).join(" | ");
    return {
      id: `qa-${q.id}`,
      kind: "question",
      subject: q.subject,
      title: `${q.subject} (${q.difficulty}): ${q.question}`,
      text: `Question: ${q.question}\nOptions: ${formattedOptions}\nCorrect Answer: ${LETTERS[q.answer]}. ${answerText}\nExplanation: ${q.explanation}`,
      searchText: `${q.subject} ${q.difficulty} ${q.question} ${q.options.join(" ")} ${q.explanation}`,
    };
  }),
];

// Precompute BM25 statistics once at module startup.
const INDEXED_DOCS = CORPUS.map((doc) => {
  const tokens = tokenize(doc.searchText);
  return {
    ...doc,
    tokens,
    tf: termFrequencies(tokens),
    bigrams: buildBigrams(tokens),
    length: tokens.length || 1,
  };
});

const AVG_DOC_LEN =
  INDEXED_DOCS.reduce((sum, doc) => sum + doc.length, 0) / Math.max(INDEXED_DOCS.length, 1);

const DOC_FREQ = new Map();
for (const doc of INDEXED_DOCS) {
  for (const term of doc.tf.keys()) {
    DOC_FREQ.set(term, (DOC_FREQ.get(term) || 0) + 1);
  }
}

const TOTAL_DOCS = INDEXED_DOCS.length;
const K1 = 1.5;
const B = 0.75;

function idf(term) {
  const df = DOC_FREQ.get(term) || 0;
  return Math.log(1 + (TOTAL_DOCS - df + 0.5) / (df + 0.5));
}

const SUBJECT_KEYWORDS = {
  DAA: ["daa", "algorithm", "complexity", "recurrence", "sorting", "heap", "dijkstra", "kruskal", "prim", "knapsack", "np", "kmp", "dp", "graph", "bellman", "floyd", "tarjan"],
  DBMS: ["dbms", "sql", "database", "acid", "normalization", "1nf", "2nf", "3nf", "bcnf", "4nf", "2pl", "transaction", "lock", "deadlock", "wal", "aries", "mvcc", "index", "join", "bplus"],
  MLT: ["mlt", "machine learning", "supervised", "unsupervised", "regression", "classification", "overfitting", "underfitting", "gradient", "svm", "kernel", "pca", "lda", "naive bayes", "neural", "relu", "sigmoid", "dropout", "resnet", "transformer", "precision", "recall", "roc"],
  "Web Technology": ["web", "html", "css", "javascript", "http", "https", "cors", "cookie", "dom", "flexbox", "grid", "promise", "closure", "websocket", "etag", "csp", "samesite", "httponly", "rest", "ajax"],
};

function detectSubjectHints(rawQuery) {
  const lower = String(rawQuery || "").toLowerCase();
  const hints = new Set();

  for (const subject of SUBJECTS) {
    if (lower.includes(subject.toLowerCase())) hints.add(subject);
  }
  for (const [subject, terms] of Object.entries(SUBJECT_KEYWORDS)) {
    if (terms.some((term) => lower.includes(term))) hints.add(subject);
  }
  return hints;
}

/**
 * Retrieve the top-K most relevant knowledge-base chunks for a query using BM25 + bigram overlap.
 */
export function retrieveKnowledge(query, { topK = 5, minScore = 1.2 } = {}) {
  const queryTokens = tokenize(query);
  if (!queryTokens.length) return [];

  const uniqueQueryTerms = [...new Set(queryTokens)];
  const queryBigrams = buildBigrams(queryTokens);
  const subjectHints = detectSubjectHints(query);

  const scored = [];
  for (const doc of INDEXED_DOCS) {
    let score = 0;
    for (const term of uniqueQueryTerms) {
      const freq = doc.tf.get(term) || 0;
      if (!freq) continue;
      const denom = freq + K1 * (1 - B + (B * doc.length) / AVG_DOC_LEN);
      score += idf(term) * ((freq * (K1 + 1)) / denom);
    }

    if (score === 0) continue;

    // Boost exact two-word phrase matches and study-note breadth.
    let bigramHits = 0;
    for (const bg of queryBigrams) {
      if (doc.bigrams.has(bg)) bigramHits++;
    }
    score += bigramHits * 1.6;

    if (doc.kind === "note") score *= 1.15;
    if (subjectHints.has(doc.subject)) score *= 1.15;

    if (score >= minScore) {
      scored.push({
        id: doc.id,
        kind: doc.kind,
        subject: doc.subject,
        title: doc.title,
        text: doc.text,
        score: Number(score.toFixed(2)),
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  // Ensure a balanced mix when multiple chunks match (prefer at most 2 notes + 3 Q&As or top-K).
  return scored.slice(0, topK);
}

/** Format retrieved chunks into grounded prompt context for Sahayak. */
export function formatRagContext(chunks) {
  if (!chunks.length) return "";
  return chunks
    .map((chunk, i) => `[${i + 1}] (${chunk.subject} · ${chunk.kind === "note" ? "Study Note" : "Quiz Bank"})\nTitle: ${chunk.title}\n${chunk.text}`)
    .join("\n\n");
}
