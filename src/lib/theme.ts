// Light mode (blue, the default) and dark mode (black and white).
// Dark mode is the `dark` class on <html>; the visitor's choice is saved in localStorage.
export type Theme = "light" | "dark";
export const THEME_KEY = "heruso-theme";
export const THEME_EVENT = "heruso-theme-change";

const ICON = { light: "/heruso-icon.svg", dark: "/heruso-icon-dark.svg" };

export function getTheme(): Theme {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function applyFavicon(theme: Theme) {
  const link = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
  if (link) link.setAttribute("href", ICON[theme]);
}

export function setTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Private browsing can block storage; the switch still works for this visit.
  }
  applyFavicon(theme);
  window.dispatchEvent(new Event(THEME_EVENT));
}

// Runs in <head> before the page paints, so dark-mode visitors never see a blue flash.
export const THEME_INIT_SCRIPT = `try{if(localStorage.getItem("${THEME_KEY}")==="dark"){document.documentElement.classList.add("dark");var l=document.querySelector('link[rel="icon"][type="image/svg+xml"]');if(l)l.setAttribute("href","${ICON.dark}")}}catch(e){}`;
