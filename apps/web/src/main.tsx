import { createRoot } from "react-dom/client";

const root = document.getElementById("root");
if (!root) {
  throw new Error("The application root is missing.");
}

createRoot(root).render(
  <main>
    <h1>Quality Intelligence Assistant</h1>
  </main>,
);
