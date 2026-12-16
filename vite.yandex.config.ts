/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Ian Lucas. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";

function ensureYandexHtml(): Plugin {
  return {
    name: "ensure-yandex-html",
    generateBundle(_options, bundle) {
      const entry = Object.values(bundle).find(
        (file) => file.type === "chunk" && file.isEntry
      );
      if (!entry || entry.type !== "chunk") {
        this.error("Yandex entry JavaScript bundle was not generated.");
      }

      const styles = Object.values(bundle)
        .filter((file) => file.type === "asset" && file.fileName.endsWith(".css"))
        .map((file) => `<link rel="stylesheet" href="/${file.fileName}">`)
        .join("\n    ");

      for (const [fileName, file] of Object.entries(bundle)) {
        if (file.type === "asset" && fileName.endsWith(".html")) {
          delete bundle[fileName];
        }
      }

      this.emitFile({
        type: "asset",
        fileName: "index.html",
        source: `<!doctype html>
<html lang="ru">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
    <meta name="theme-color" content="#090b10">
    <meta name="description" content="CS2 Skin Simulator — открывай кейсы и собирай инвентарь.">
    <title>CS2 Skin Simulator</title>
    ${styles}
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/${entry.fileName}"></script>
  </body>
</html>`
      });
    }
  };
}

export default defineConfig({
  publicDir: false,
  esbuild: {
    jsx: "automatic"
  },
  plugins: [ensureYandexHtml()],
  build: {
    outDir: "dist-yandex",
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      input: resolve(process.cwd(), "yandex.html")
    }
  },
  server: {
    port: 4173
  }
});
