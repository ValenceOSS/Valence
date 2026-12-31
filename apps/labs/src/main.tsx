import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@ValenceLabsSite/App";
import { TooltipScope } from "@ValenceLabs/core/components/TooltipScope/TooltipScope";
import "@ValenceLabs/core/styles/tokens.css";
import "@ValenceLabsSite/styles/lab.css";

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <StrictMode>
      <TooltipScope>
        <App />
      </TooltipScope>
    </StrictMode>,
  );
