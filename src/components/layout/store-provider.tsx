"use client";

import { useEffect, useState } from "react";
import { usePayScope } from "@/store/use-payscope";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const theme = usePayScope((state) => state.theme);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const finish = () => setReady(true);
    const unsubscribe = usePayScope.persist.onFinishHydration(finish);
    void usePayScope.persist.rehydrate();
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!ready) return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = theme === "dark" || (theme === "system" && media.matches);
      document.documentElement.classList.toggle("dark", dark);
      document.documentElement.style.colorScheme = dark ? "dark" : "light";
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [ready, theme]);

  return children;
}

export function ThemeToggle() {
  const theme = usePayScope((state) => state.theme);
  const setTheme = usePayScope((state) => state.setTheme);
  const next = theme === "light" ? "dark" : theme === "dark" ? "system" : "light";
  const label = theme === "light" ? "Light theme" : theme === "dark" ? "Dark theme" : "System theme";
  return (
    <button className="btn btn-ghost" type="button" aria-label={`${label}. Switch theme.`} onClick={() => setTheme(next)}>
      {label}
    </button>
  );
}
