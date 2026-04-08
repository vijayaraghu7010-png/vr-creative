"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

type ThemeMode = "light" | "dark" | "system";
type ResolvedTheme = "light" | "dark";

type ThemeContextValue = {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: ThemeMode) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") {
    return "light";
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function applyTheme(theme: ThemeMode) {
  const root = document.documentElement;
  const resolvedTheme = theme === "system" ? getSystemTheme() : theme;
  root.classList.toggle("dark", resolvedTheme === "dark");
}

export function ThemeProvider({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [theme, setThemeState] = useState<ThemeMode>("system");
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("light");

  useEffect(() => {
    const storedTheme = (localStorage.getItem("velora-theme") as ThemeMode | null) ?? "system";
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const syncTheme = (nextTheme: ThemeMode) => {
      const nextResolved = nextTheme === "system" ? getSystemTheme() : nextTheme;
      setThemeState(nextTheme);
      setResolvedTheme(nextResolved);
      applyTheme(nextTheme);
    };

    syncTheme(storedTheme);

    const handleChange = () => {
      const currentTheme =
        (localStorage.getItem("velora-theme") as ThemeMode | null) ?? "system";

      if (currentTheme === "system") {
        syncTheme("system");
      }
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  const setTheme = (nextTheme: ThemeMode) => {
    localStorage.setItem("velora-theme", nextTheme);
    const nextResolved = nextTheme === "system" ? getSystemTheme() : nextTheme;
    setThemeState(nextTheme);
    setResolvedTheme(nextResolved);
    applyTheme(nextTheme);
  };

  const value = useMemo(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
    }),
    [resolvedTheme, theme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider.");
  }

  return context;
}
