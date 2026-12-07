import { useEffect, useState } from "react";
import { loadTheme, saveTheme } from "../utils/storage.js";

/** Manage light/dark theme state and sync Tailwind's root dark class. */
export function useTheme() {
  const [theme, setTheme] = useState(loadTheme);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
    saveTheme(theme);
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === "dark" ? "light" : "dark"));

  return { theme, toggleTheme };
}
