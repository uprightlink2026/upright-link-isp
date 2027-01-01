"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type ThemeMode = "light" | "dark";

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  setTheme: () => {},
  toggleTheme: () => {},
});

function applyDomTheme(mode: ThemeMode) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (mode === "dark") {
    root.classList.add("theme-dark");
    root.classList.add("admin-dark");
  } else {
    root.classList.remove("theme-dark");
    root.classList.remove("admin-dark");
  }
  // Sync native Android APK status bar, splash & bottom nav when running inside the app
  try {
    const bridge = (window as unknown as { AndroidTheme?: { setTheme?: (m: string) => void } })
      .AndroidTheme;
    bridge?.setTheme?.(mode);
  } catch {
    // ignore outside Android WebView
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("light");

  useEffect(() => {
    try {
      // Clear legacy admin-only dark preference so Light Mode is strictly default
      window.localStorage.removeItem("ul_admin_dark");
      const saved = window.localStorage.getItem("ul_theme");
      const initial: ThemeMode = saved === "dark" ? "dark" : "light";
      setThemeState(initial);
      applyDomTheme(initial);
    } catch {
      applyDomTheme("light");
    }
  }, []);

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
    applyDomTheme(mode);
    try {
      window.localStorage.setItem("ul_theme", mode);
    } catch {
      // ignore storage errors
    }
  };

  const toggleTheme = () => setTheme(theme === "light" ? "dark" : "light");

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
