import { createRoot } from "react-dom/client";
import { DrawingWorkspace } from "./drawing/drawing-workspace";
import "./drawing/drawing.css";

const root = document.getElementById("root");
if (!root) {
  throw new Error("The application root is missing.");
}

createRoot(root).render(<DrawingWorkspace />);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}offline-worker.js`).catch((error) => {
    console.warn("QIA could not cache the app for offline startup.", error);
  });
}
