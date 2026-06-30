import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { router } from "./app/router";
import "./index.css";

const rootEl = document.getElementById("root");
if (!rootEl) {
  throw new Error('missing #root element: index.html must define <div id="root">');
}

createRoot(rootEl).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
