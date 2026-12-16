/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Ian Lucas. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { resolve } from "node:path";
import { defineConfig } from "vite";

const renameYandexEntry = {
  name: "rename-yandex-entry",
  generateBundle(_options: unknown, bundle: Record<string, any>) {
    const html = bundle["yandex.html"];
    if (html !== undefined) {
      delete bundle["yandex.html"];
      bundle["index.html"] = { ...html, fileName: "index.html" };
    }
  }
};

export default defineConfig({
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
