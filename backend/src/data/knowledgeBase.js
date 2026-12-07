export const STUDY_NOTES = [
  // ---------- DAA ----------
  {
    id: "kb-daa-asymptotics",
    subject: "DAA",
    title: "Asymptotic Notations & Recurrences (Master Theorem)",
    tags: ["big-o", "omega", "theta", "master theorem", "recurrence", "complexity"],
    content:
      "Big-O gives an asymptotic upper bound, Big-Omega (Ω) gives a lower bound, and Big-Theta (Θ) gives a tight bound. " +
      "For divide-and-conquer recurrences T(n) = aT(n/b) + f(n) with a ≥ 1, b > 1: compare f(n) against n^(log_b a). " +
      "Case 1: if f(n) = O(n^(log_b a - ε)), T(n) = Θ(n^(log_b a)). " +
      "Case 2: if f(n) = Θ(n^(log_b a) log^k n), T(n) = Θ(n^(log_b a) log^(k+1) n) — e.g., T(n) = 2T(n/2) + n = Θ(n log n). " +
      "Case 3: if f(n) = Ω(n^(log_b a + ε)) with regularity, T(n) = Θ(f(n)) — e.g., T(n) = 3T(n/2) + n² gives Θ(n²). " +
      "Unbalanced splits like T(n) = T(n/3) + T(2n/3) + n resolve to Θ(n log n) via recursion-tree analysis.",
  },
  {
    id: "kb-daa-sorting-searching",
    subject: "DAA",
    title: "Sorting, Searching & Lower Bounds",
    tags: ["binary search", "merge sort", "quicksort", "insertion sort", "counting sort", "heap", "lower bound"],
    content:
      "Binary search on a sorted array runs in O(log n) time and O(1) iterative auxiliary space. " +
      "Comparison-based sorting algorithms have a decision-tree lower bound of Ω(n log n). " +
      "Merge Sort is stable, uses divide-and-conquer, runs in Θ(n log n) worst-case time, and uses O(n) auxiliary space. " +
      "Quicksort averages O(n log n) with in-place partitioning (unstable) but degrades to O(n²) with poor pivots. " +
      "Insertion Sort takes O(n) best-case time on nearly sorted input and O(n²) worst case. " +
      "Counting Sort is non-comparison-based and runs in O(n + k) for integer keys in range k. " +
      "Building a binary heap bottom-up takes O(n) time; extract-min/max takes O(log n). Randomized Quickselect and deterministic median-of-medians find the k-th smallest element in O(n) expected / worst-case time.",
  },
  {
    id: "kb-daa-graphs",
    subject: "DAA",
    title: "Graph Traversals, Topological Sort & Shortest Paths",
    tags: ["bfs", "dfs", "dijkstra", "bellman-ford", "floyd-warshall", "johnson", "topological", "tarjan", "scc"],
    content:
      "BFS uses a FIFO queue and DFS uses a stack/recursion; both take O(V + E) on adjacency lists. " +
      "Topological sort applies to Directed Acyclic Graphs (DAGs) via DFS finish times or Kahn's in-degree-0 algorithm. " +
      "Dijkstra's greedy shortest-path algorithm fails with negative edge weights. Bellman-Ford relaxes all E edges V−1 times in O(VE) and handles negative weights (and detects negative cycles). " +
      "Floyd-Warshall computes all-pairs shortest paths in O(V³) DP. Johnson's algorithm combines Bellman-Ford reweighting with Dijkstra from each vertex. " +
      "Tarjan's algorithm finds Strongly Connected Components (SCCs) in O(V + E) in a single DFS using discovery times and low-link values.",
  },
  {
    id: "kb-daa-mst-greedy-dp",
    subject: "DAA",
    title: "Greedy Algorithms, MST & Dynamic Programming",
    tags: ["prim", "kruskal", "union-find", "knapsack", "lcs", "huffman", "matrix chain", "dp", "greedy"],
    content:
      "Prim's and Kruskal's algorithms find Minimum Spanning Trees (MST); Kruskal sorts edges and detects cycles via Disjoint Set Union (Union-Find). With union-by-rank and path compression, m operations take O(m α(n)). " +
      "Fractional Knapsack is solved optimally by greedy value/weight sorting; 0/1 Knapsack requires DP in O(nW) pseudo-polynomial time (W can be exponential in input bit-length). " +
      "Dynamic programming requires optimal substructure and overlapping subproblems: LCS takes O(mn), and Matrix Chain Multiplication takes O(n³). " +
      "Huffman coding greedily merges lowest-frequency nodes for optimal prefix codes. Backtracking (e.g., N-Queens) prunes invalid partial candidates early.",
  },
  {
    id: "kb-daa-flow-strings-np",
    subject: "DAA",
    title: "Network Flow, String Matching & NP-Completeness",
    tags: ["max-flow", "min-cut", "ford-fulkerson", "edmonds-karp", "kmp", "rabin-karp", "np-complete", "sat", "approximation"],
    content:
      "The Max-Flow Min-Cut Theorem states maximum s-t flow equals minimum s-t cut capacity. Ford-Fulkerson runs in O(EF) for integer capacities, while Edmonds-Karp uses BFS shortest augmenting paths in O(VE²). " +
      "KMP string matching precomputes the Longest Proper Prefix-Suffix (LPS) table to achieve O(n + m) time. Rabin-Karp uses rolling hashes and can degrade to O(nm) on spurious collisions. " +
      "NP contains problems whose solutions are verifiable in polynomial time. SAT was the first NP-complete problem (Cook-Levin theorem); Hamiltonian Cycle and Vertex Cover are classic NP-complete problems. Taking both endpoints of a maximal matching yields a 2-approximation for Vertex Cover.",
  },

  // ---------- DBMS ----------
  {
    id: "kb-dbms-sql-keys",
    subject: "DBMS",
    title: "SQL Commands, Keys & Relational Concepts",
    tags: ["sql", "ddl", "dml", "primary key", "foreign key", "candidate key", "superkey", "where", "having", "joins"],
    content:
      "DDL (CREATE, ALTER, DROP, TRUNCATE) defines/removes structure; DML (SELECT, INSERT, UPDATE, DELETE) manipulates rows. " +
      "A superkey uniquely identifies tuples; a candidate key is a minimal superkey; one candidate key is chosen as the primary key (unique, NOT NULL). Foreign keys enforce referential integrity across tables. " +
      "WHERE filters individual rows before grouping; HAVING filters aggregated groups after GROUP BY. " +
      "INNER JOIN returns matched rows; LEFT OUTER JOIN keeps all left rows (filling NULLs on unmatched right rows); CROSS JOIN yields the Cartesian product. Relational projection (π) picks columns; selection (σ) filters rows.",
  },
  {
    id: "kb-dbms-normalization",
    subject: "DBMS",
    title: "Normalization: 1NF, 2NF, 3NF, BCNF & 4NF",
    tags: ["1nf", "2nf", "3nf", "bcnf", "4nf", "normalization", "functional dependency", "armstrong", "lossless"],
    content:
      "1NF requires atomic (indivisible) attribute values. 2NF eliminates partial dependencies on a composite candidate key. " +
      "3NF removes transitive dependencies of non-prime attributes on keys; 3NF synthesis always guarantees both lossless-join and dependency preservation. " +
      "BCNF requires that for every non-trivial functional dependency X → Y, X must be a superkey (stricter than 3NF, though occasionally sacrifices dependency preservation). " +
      "4NF eliminates non-trivial multivalued dependencies (X ↠ Y) where X is not a superkey. " +
      "Armstrong's axioms are Reflexivity, Augmentation, and Transitivity. Decomposition of R into R1, R2 is lossless-join iff (R1 ∩ R2) → R1 or (R1 ∩ R2) → R2 holds in F+.",
  },
  {
    id: "kb-dbms-transactions-acid",
    subject: "DBMS",
    title: "ACID Properties, Anomalies & Isolation Levels",
    tags: ["acid", "dirty read", "non-repeatable read", "phantom read", "lost update", "isolation", "serializable", "mvcc"],
    content:
      "ACID stands for Atomicity (all-or-nothing), Consistency (valid state transitions), Isolation (concurrent execution equivalence), and Durability (committed changes survive crashes). " +
      "Concurrency anomalies: Dirty read (reading uncommitted data), Non-repeatable read (re-reading a row sees committed changes), Phantom read (new rows appear matching a predicate), Lost update (overlapping read-modify-writes overwrite each other). " +
      "Per the SQL standard, only Serializable prevents phantom reads. MVCC allows readers to inspect consistent snapshots without blocking writers.",
  },
  {
    id: "kb-dbms-concurrency-recovery",
    subject: "DBMS",
    title: "Serializability, Locking, Deadlocks, WAL & ARIES Recovery",
    tags: ["2pl", "strict 2pl", "precedence graph", "conflict serializable", "wal", "aries", "wait-die", "wound-wait", "b+ tree"],
    content:
      "A schedule is conflict serializable iff its precedence (conflict) graph is acyclic; every conflict-serializable schedule is view-serializable (blind writes create the converse gap). " +
      "2PL guarantees conflict serializability (not deadlock freedom); Strict 2PL holds exclusive locks until commit/abort, ensuring cascadeless, recoverable schedules. " +
      "Deadlock prevention: Wait-Die lets older wait and aborts younger; Wound-Wait aborts younger when an older transaction requests its lock. " +
      "Write-Ahead Logging (WAL) forces log records to stable storage before modified data pages. ARIES recovery runs Analysis → Redo → Undo using checkpoints to bound recovery scans. " +
      "B+ trees store data pointers in leaves with linked leaf scans and high internal fan-out; a table has at most one clustered index ordering physical rows.",
  },

  // ---------- MLT ----------
  {
    id: "kb-mlt-fundamentals",
    subject: "MLT",
    title: "Supervised, Unsupervised, Splitting & Bias-Variance",
    tags: ["supervised", "unsupervised", "reinforcement", "overfitting", "underfitting", "bias", "variance", "cross-validation"],
    content:
      "Supervised learning uses labeled inputs (classification for discrete classes, regression for continuous targets). Unsupervised learning discovers structure in unlabeled data (K-means clustering, PCA). Reinforcement learning optimizes actions via environment rewards. " +
      "Train/validation/test splits evaluate generalization and tune hyperparameters without leaking test data; scalers/encoders must be fit only on training folds. " +
      "Overfitting (high variance, low bias) fits training noise; underfitting (high bias) fails to capture underlying patterns. Expected MSE decomposes into Bias² + Variance + Irreducible Noise.",
  },
  {
    id: "kb-mlt-metrics-regularization",
    subject: "MLT",
    title: "Evaluation Metrics, Regularization & Optimization",
    tags: ["precision", "recall", "f1", "roc", "auc", "l1", "l2", "lasso", "ridge", "gradient descent", "adam"],
    content:
      "Precision = TP / (TP + FP); Recall = TP / (TP + FN); F1 = 2·P·R / (P + R) (harmonic mean). Accuracy misleads on imbalanced classes; ROC-AUC measures ranking across all thresholds. " +
      "L1 (Lasso) adds λΣ|wᵢ| and produces sparse zero weights (diamond constraint corners); L2 (Ridge) adds λΣwᵢ² and shrinks weights smoothly. " +
      "Gradient descent steps along the negative gradient; too large a learning rate diverges. Mini-batch SGD balances gradient variance and speed. Adam combines Momentum (1st moment) and RMSProp (2nd moment) with bias correction.",
  },
  {
    id: "kb-mlt-classical-models",
    subject: "MLT",
    title: "Trees, Ensembles, SVM, Naive Bayes, PCA & EM",
    tags: ["decision tree", "random forest", "bagging", "boosting", "svm", "kernel trick", "naive bayes", "pca", "lda", "em", "t-sne"],
    content:
      "Decision trees split using Information Gain or Gini impurity. Bagging (e.g., Random Forest) trains parallel decorrelated learners to cut variance; Boosting (e.g., GBDT fitting negative gradients / pseudo-residuals) trains sequentially to cut bias. " +
      "SVMs maximize the margin defined by support vectors; soft margins use slack variables ξᵢ with trade-off C, and the kernel trick computes high-dimensional inner products K(x, y) implicitly. " +
      "Naive Bayes assumes conditional independence of features given the class. PCA finds orthogonal directions of maximum variance (unsupervised), while LDA maximizes class separability (supervised). " +
      "EM alternates Expectation and Maximization for MLE with latent variables. t-SNE uses Student-t heavy tails in low dimensions to avoid the crowding problem.",
  },
  {
    id: "kb-mlt-deep-learning",
    subject: "MLT",
    title: "Neural Networks, Activations, ResNets & Attention",
    tags: ["relu", "sigmoid", "vanishing gradient", "dropout", "batch norm", "resnet", "attention", "transformer", "xavier"],
    content:
      "Sigmoid maps inputs to (0, 1); ReLU f(x) = max(0, x) avoids positive-region saturation. Sigmoid/tanh in deep nets suffer from vanishing gradients; Xavier/Glorot initialization scales variance by 1/(n_in + n_out). " +
      "Batch Normalization normalizes layer activations per mini-batch; Dropout randomly zeroes activations during training; Early stopping halts when validation loss rises. " +
      "Residual skip connections in ResNets provide gradient highways in very deep networks. Transformers scale attention QKᵀ by 1/√d_k so softmax doesn't saturate into tiny-gradient regions. Categorical cross-entropy is standard for softmax multi-class outputs.",
  },

  // ---------- Web Technology ----------
  {
    id: "kb-web-html-css",
    subject: "Web Technology",
    title: "HTML5 Semantics, CSS Box Model, Flexbox, Grid & Rendering",
    tags: ["html", "css", "box model", "specificity", "flexbox", "grid", "position", "reflow", "repaint", "critical rendering path"],
    content:
      "Semantic HTML5 tags (<nav>, <header>, <section>, alt attributes) aid accessibility and structure. " +
      "CSS box model from inside out: content → padding → border → margin. Specificity hierarchy (excluding !important): inline styles > ID (#) > class (.) > element. " +
      "Flexbox uses justify-content on the main axis and align-items on the cross axis; Grid repeat(3, 1fr) makes 3 equal columns. `position: absolute` anchors to the nearest positioned (non-static) ancestor. " +
      "Critical Rendering Path: DOM + CSSOM → Render Tree → Layout (reflow) → Paint (repaint) → Composite. Geometry changes cause reflow; color changes cause repaint; transform/opacity stay on the compositor.",
  },
  {
    id: "kb-web-js-async",
    subject: "Web Technology",
    title: "JavaScript Scope, Closures, Event Loop, Promises & DOM",
    tags: ["javascript", "closure", "this", "arrow function", "event loop", "microtask", "promise", "weakmap", "freeze", "delegation"],
    content:
      "`===` compares value and type without coercion; `const` prevents reassignment in block scope; `undefined` is uninitialized while `null` is intentionally empty. " +
      "Closures retain access to their outer lexical scope; arrow functions capture lexical `this`. `Object.freeze()` is shallow; `WeakMap` holds object keys weakly for GC. " +
      "Event Loop: after each synchronous call stack finishes, all pending microtasks (Promise callbacks, queueMicrotask) drain before the next macrotask (setTimeout, I/O). " +
      "`Promise.all()` fails fast on first rejection; `Promise.allSettled()` waits for all outcomes. Event delegation uses event bubbling on a parent listener; `preventDefault()` cancels browser default actions.",
  },
  {
    id: "kb-web-http-security",
    subject: "Web Technology",
    title: "HTTP, Caching, CORS, Cookies, WebSockets & Web Security",
    tags: ["http", "https", "rest", "status code", "cors", "preflight", "cookie", "httponly", "samesite", "csp", "etag", "cache-control", "websocket"],
    content:
      "HTTP uses port 80; HTTPS uses port 443. HTTP/2 multiplexes concurrent streams over one TCP connection. Status codes: 301 permanent redirect, 302 temporary redirect, 401 unauthorized, 403 forbidden, 404 not found, 500 server error. PUT is idempotent resource replacement. " +
      "`Cache-Control: no-cache` stores but must revalidate (e.g., via ETag / If-None-Match → 304); `no-store` forbids caching. " +
      "CORS uses `Access-Control-Allow-Origin` and sends preflight `OPTIONS` requests for non-simple requests (e.g., JSON, PUT/DELETE, custom headers). " +
      "`HttpOnly` hides cookies from `document.cookie` (mitigating XSS theft); `SameSite=Lax` blocks cross-site POST subrequest cookies (mitigating CSRF); CSP restricts allowed script sources against XSS. WebSockets provide full-duplex persistent connections.",
  },
];
