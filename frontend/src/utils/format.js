/** Format seconds as MM:SS for the quiz timer. */
export const formatClock = (seconds) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

/** Format seconds as "Xm Ys" for quiz results. */
export const formatDuration = (seconds) =>
  `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
