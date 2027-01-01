import React from "react";
import ReactDOM from "react-dom/client";
import "./app/globals.css";
import { LanguageProvider } from "./lib/i18n";
import { ThemeProvider } from "./lib/theme";
import App from "./App";

if (typeof window !== "undefined" && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Service worker registration skipped on unsupported context
    });
  });
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider>
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </ThemeProvider>
  </React.StrictMode>
);
