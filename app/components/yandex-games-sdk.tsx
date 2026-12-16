/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Ian Lucas. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { useEffect } from "react";

type YandexSdk = {
  features?: {
    LoadingAPI?: { ready: () => void };
    GameplayAPI?: { start: () => void; stop: () => void };
  };
};

declare global {
  interface Window {
    YaGames?: { init: () => Promise<YandexSdk> };
  }
}

/**
 * Connects the Yandex Games platform when the game is opened inside its
 * player. The simulator remains usable in an ordinary browser if the SDK
 * is unavailable (for local development and preview builds).
 */
export function YandexGamesSdk() {
  useEffect(() => {
    let disposed = false;
    let sdk: YandexSdk | undefined;
    let started = false;

    const start = () => {
      if (!started && !document.hidden) {
        sdk?.features?.GameplayAPI?.start();
        started = true;
      }
    };

    const stop = () => {
      if (started) {
        sdk?.features?.GameplayAPI?.stop();
        started = false;
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) stop();
      else start();
    };

    const initialize = async () => {
      try {
        if (!window.YaGames) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement("script");
            script.src = "https://sdk.games.s3.yandex.net/sdk.js";
            script.async = true;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error("Yandex Games SDK failed to load"));
            document.head.appendChild(script);
          });
        }

        if (disposed || !window.YaGames) return;
        sdk = await window.YaGames.init();
        if (disposed) return;

        sdk.features?.LoadingAPI?.ready();
        start();
      } catch {
        // Running outside Yandex Games is a supported development scenario.
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    void initialize();

    return () => {
      disposed = true;
      stop();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return null;
}
