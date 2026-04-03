// Configure Monaco Editor workers to use bundled versions
// This makes Monaco work offline in the Electron desktop app
// without fetching anything from CDN at runtime.

import { loader } from "@monaco-editor/react";
import * as monaco from "monaco-editor";

// Tell @monaco-editor/react to use the already-imported monaco instance
// instead of loading it dynamically from a CDN.
// This requires monaco-editor to be in package.json (which it is).
loader.config({ monaco });

// Configure web workers using blob: URLs from the bundled worker scripts.
// Vite will bundle these correctly when building for production.
self.MonacoEnvironment = {
  getWorker(_, label) {
    const getWorkerModule = (moduleUrl, label) => {
      return new Worker(
        new URL(moduleUrl, import.meta.url),
        { type: "module", name: label }
      );
    };

    switch (label) {
      case "json":
        return getWorkerModule(
          "monaco-editor/esm/vs/language/json/json.worker",
          label
        );
      case "css":
      case "scss":
      case "less":
        return getWorkerModule(
          "monaco-editor/esm/vs/language/css/css.worker",
          label
        );
      case "html":
      case "handlebars":
      case "razor":
        return getWorkerModule(
          "monaco-editor/esm/vs/language/html/html.worker",
          label
        );
      case "typescript":
      case "javascript":
        return getWorkerModule(
          "monaco-editor/esm/vs/language/typescript/ts.worker",
          label
        );
      default:
        return getWorkerModule(
          "monaco-editor/esm/vs/editor/editor.worker",
          label
        );
    }
  },
};

export { monaco };
