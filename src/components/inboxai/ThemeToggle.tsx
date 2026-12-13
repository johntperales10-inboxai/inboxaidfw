import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { applyFavicon, getTheme, setTheme, THEME_EVENT, type Theme } from "@/lib/theme";

// One button that flips between light mode (blue) and dark mode (black and white).
export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setLocal] = useState<Theme>("light");

  useEffect(() => {
    const sync = () => setLocal(getTheme());
    sync();
    applyFavicon(getTheme());
    window.addEventListener(THEME_EVENT, sync);
    return () => window.removeEventListener(THEME_EVENT, sync);
  }, []);

  const next: Theme = theme === "dark" ? "light" : "dark";
  const label = next === "dark" ? "Switch to dark mode" : "Switch to light mode";
  return (
    <button type="button" className={className} aria-label={label} title={label} onClick={() => setTheme(next)}>
      {theme === "dark" ? <Sun className="size-[18px]" aria-hidden="true" /> : <Moon className="size-[18px]" aria-hidden="true" />}
    </button>
  );
}
