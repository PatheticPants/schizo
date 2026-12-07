import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "@fontsource-variable/big-shoulders-display/wght";
import "@fontsource-variable/newsreader/opsz";
import "@fontsource-variable/newsreader/opsz-italic";
import "@fontsource/ibm-plex-mono/latin-400";
import "@fontsource/ibm-plex-mono/latin-500";
import "@fontsource/ibm-plex-mono/latin-600";

import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/app.css";

import { App } from "./App";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
