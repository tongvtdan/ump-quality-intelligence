import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";

export default defineConfig({
  build: { license: { fileName: "third-party-licenses.md" } },
  plugins: [{
    name: "qia-offline-shell",
    apply: "build",
    enforce: "post",
    generateBundle(_options, bundle) {
      const files = Object.keys(bundle).filter((name) => name.endsWith(".js") || name.endsWith(".css")).sort();
      const html = bundle["index.html"];
      if (html?.type !== "asset") this.error("The offline shell requires the built index.html.");
      const version = createHash("sha256").update(files.join("\n")).update(html.source).digest("hex");
      const worker = readFileSync(new URL("./offline-worker.js", import.meta.url), "utf8");
      this.emitFile({
        type: "asset",
        fileName: "offline-worker.js",
        source: `const version = ${JSON.stringify(version)};\nconst assets = ${JSON.stringify(["index.html", ...files])};\n${worker}`,
      });
    },
  }],
});
