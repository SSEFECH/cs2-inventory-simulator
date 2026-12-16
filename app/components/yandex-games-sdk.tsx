/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Ian Lucas. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { useEffect, useRef, useState } from "react";
import { useInventory } from "./app-context";
import { safeLoadInventory } from "~/shared/inventory";

type YandexPlayer = {
  getData: (keys?: string[]) => Promise<Record<string, unknown>>;
  setData: (data: Record<string, unknown>, flush?: boolean) => Promise<void>;
};

type YandexSdk = {
  features?: {
    LoadingAPI?: { ready: () => void };
    GameplayAPI?: { start: () => void; stop: () => void };
  };
  getPlayer?: () => Promise<YandexPlayer>;
};

declare global {
  interface Window {
    YaGames?: { init: () => Promise<YandexSdk> };
  }
}

/**
 * Connects Yandex Games when running inside its player. The simulator remains
 * usable in a regular browser; its existing local inventory cache is retained.
 */
export function YandexGamesSdk() {
  const [inventory, setInventory] = useInventory();
  const setInventoryRef = useRef(setInventory);
  setInventoryRef.current = setInventory;
  const [cloudPlayer, setCloudPlayer] = useState<YandexPlayer>();
  const [cloudReady, setCloudReady] = useState(false);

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
            // Yandex replaces /sdk.js when the game is launched from its player.
            script.src = "/sdk.js";
            script.async = true;
            script.onload = () => resolve();
            script.onerror = () =>
              reject(new Error("Yandex Games SDK is unavailable"));
            document.head.appendChild(script);
          });
        }

        if (disposed || !window.YaGames) return;
        sdk = await window.YaGames.init();
        if (disposed) return;

        if (sdk.getPlayer) {
          try {
            const player = await sdk.getPlayer();
            const saved = await player.getData(["cs2Inventory"]);
            if (disposed) return;

            if (typeof saved.cs2Inventory === "string") {
              const restored = safeLoadInventory(saved.cs2Inventory);
              if (restored !== undefined) setInventoryRef.current(restored);
            }
            setCloudPlayer(player);
          } catch {
            // Local inventory remains available if cloud saves are unavailable.
          }
        }

        if (disposed) return;
        setCloudReady(true);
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

  useEffect(() => {
    if (!cloudReady || cloudPlayer === undefined) return;
    const timeout = window.setTimeout(() => {
      void cloudPlayer
        .setData({ cs2Inventory: inventory.stringify() }, false)
        .catch(() => {
          // Local cache remains the fallback if the cloud write fails.
        });
    }, 1200);

    return () => window.clearTimeout(timeout);
  }, [cloudPlayer, cloudReady, inventory]);

  return null;
}
