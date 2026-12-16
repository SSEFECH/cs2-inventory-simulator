/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Ian Lucas. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";

const renameYandexEntry: Plugin = {
  name: "rename-yandex-entry",
  enforce: "post",
  generateBundle(_options, bundle) {
    const html = bundle["yandex.html"];
    if (html?.type === "asset") {
      delete bundle["yandex.html"];
      bundle["index.html"] = { ...html, fileName: "index.html" };
    }
  }
};

export default defineConfig({
  publicDir: false,
  plugins: [renameYandexEntry],
  esbuild: {
    jsx: "automatic"
  },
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
