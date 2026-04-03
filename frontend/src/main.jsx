import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";

// Configure Monaco workers before anything else loads
import "./lib/monacoWorkers.js";

import App from "./App.jsx";
import { Onboarding }     from "./components/Onboarding.jsx";
import { ErrorBoundary }  from "./components/ErrorBoundary.jsx";
import { BackendStatus }  from "./components/BackendStatus.jsx";

const ONBOARDING_KEY = "ai_dev_onboarding_done_v1";

function Root() {
  const [done, setDone] = useState(() => {
    try { return !!localStorage.getItem(ONBOARDING_KEY); } catch { return false; }
  });

  const finish = () => {
    try { localStorage.setItem(ONBOARDING_KEY, "1"); } catch {}
    setDone(true);
  };

  return (
    <ErrorBoundary>
      {done ? <App /> : <Onboarding onDone={finish} />}
      <BackendStatus />
    </ErrorBoundary>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Root />
  </StrictMode>
);
