import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";
import "./light-theme.css";
import "./theme-controls.css";
import "./palette.css";
import "./intelligence.css";
import "./experience.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode><App /></React.StrictMode>
);