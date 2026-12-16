/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Ian Lucas. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import {
  CS2Economy,
  CS2_ITEMS,
  CS2Inventory,
  CS2ItemType
} from "@ianlucas/cs2-lib";
import { english } from "@ianlucas/cs2-lib/translations/english";
import { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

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
  adv?: {
    showFullscreenAdv: (options: {
      callbacks: {
        onClose: (wasShown: boolean) => void;
        onError: (error: unknown) => void;
      };
    }) => void;
  };
};

declare global {
  interface Window {
    YaGames?: { init: () => Promise<YandexSdk> };
  }
}

CS2Economy.load({ items: CS2_ITEMS, language: english });

const STORAGE_KEY = "cs2-yandex-inventory-v1";

function loadInventory() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? CS2Inventory.load(raw) : new CS2Inventory();
  } catch {
    return new CS2Inventory();
  }
}

function App() {
  const [inventory, setInventory] = useState(loadInventory);
  const [section, setSection] = useState<"cases" | "inventory">("cases");
  const [search, setSearch] = useState("");
  const [lastDrop, setLastDrop] = useState<number>();
  const [notice, setNotice] = useState("Локальное сохранение включено");
  const [sdk, setSdk] = useState<YandexSdk>();
  const [player, setPlayer] = useState<YandexPlayer>();
  const [opening, setOpening] = useState(false);

  const cases = useMemo(
    () =>
      CS2Economy.filterItems({})
        .filter((item) => item.type === CS2ItemType.Container && !item.isDefault)
        .filter((item) => item.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()))
        .sort((a, b) => a.name.localeCompare(b.name))
        .slice(0, 60),
    [search]
  );

  const ownedCases = inventory.getAll().filter((item) => item.isContainer());
  const ownedItems = inventory.getAll().filter((item) => !item.isContainer());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, inventory.stringify());
    } catch {
      setNotice("Браузер не разрешил локальное сохранение");
    }
  }, [inventory]);

  useEffect(() => {
    let disposed = false;
    let started = false;
    let platform: YandexSdk | undefined;

    const startGameplay = () => {
      if (!started && !document.hidden) {
        platform?.features?.GameplayAPI?.start();
        started = true;
      }
    };
    const stopGameplay = () => {
      if (started) {
        platform?.features?.GameplayAPI?.stop();
        started = false;
      }
    };
    const onVisibility = () => {
      if (document.hidden) stopGameplay();
      else startGameplay();
    };

    const initialize = async () => {
      try {
        if (!window.YaGames) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement("script");
            script.src = "/sdk.js";
            script.async = true;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error("SDK not available"));
            document.head.appendChild(script);
          });
        }
        if (disposed || !window.YaGames) return;
        platform = await window.YaGames.init();
        if (disposed) return;
        setSdk(platform);
        if (platform.getPlayer) {
          try {
            const cloudPlayer = await platform.getPlayer();
            const saved = await cloudPlayer.getData(["cs2Inventory"]);
            if (disposed) return;
            if (typeof saved.cs2Inventory === "string") {
              try {
                setInventory(CS2Inventory.load(saved.cs2Inventory));
                setNotice("Инвентарь загружен из облака Яндекса");
              } catch {
                setNotice("Облачное сохранение повреждено — используем локальное");
              }
            }
            setPlayer(cloudPlayer);
          } catch {
            setNotice("Облако недоступно — локальное сохранение активно");
          }
        }
        platform.features?.LoadingAPI?.ready();
        startGameplay();
      } catch {
        // Standalone browser preview: local saves work without Yandex SDK.
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    void initialize();
    return () => {
      disposed = true;
      stopGameplay();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    if (!player) return;
    const timeout = window.setTimeout(() => {
      void player
        .setData({ cs2Inventory: inventory.stringify() }, true)
        .then(() => setNotice("Облачное сохранение Яндекса обновлено"))
        .catch(() => setNotice("Не удалось обновить облако — локальная копия сохранена"));
    }, 900);
    return () => window.clearTimeout(timeout);
  }, [inventory, player]);

  function addCase(id: number) {
    setInventory(inventory.add({ id }));
    setNotice("Кейс добавлен в инвентарь");
    setSection("inventory");
  }

  function openCase(uid: number) {
    if (opening) return;
    const selectedCase = inventory.get(uid);
    if (!selectedCase.isContainer()) return;
    try {
      setOpening(true);
      window.setTimeout(() => {
        try {
          const drop = selectedCase.unlockContainer();
          setInventory((current) => current.unlockContainer(drop, uid));
          setLastDrop(drop.id);
          setNotice("Кейс открыт — предмет добавлен в инвентарь");
        } catch {
          setNotice("Не удалось открыть этот контейнер");
        } finally {
          setOpening(false);
        }
      }, 1100);
    } catch {
      setOpening(false);
      setNotice("Не удалось открыть этот контейнер");
    }
  }

  function showAd() {
    if (!sdk?.adv) {
      setNotice("Реклама доступна после запуска игры на платформе Яндекс");
      return;
    }
    sdk.adv.showFullscreenAdv({
      callbacks: {
        onClose: () => setNotice("Спасибо за просмотр!"),
        onError: () => setNotice("Реклама сейчас недоступна")
      }
    });
  }

  function clearInventory() {
    if (!window.confirm("Точно очистить весь инвентарь?")) return;
    setInventory(new CS2Inventory());
    setLastDrop(undefined);
    setNotice("Инвентарь очищен");
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={() => setSection("cases")}>
          <span className="brand-mark">S</span>
          <span>SKIN<span>BRO</span></span>
        </a>
        <div className="side-label">СИМУЛЯТОР</div>
        <button className={section === "cases" ? "nav active" : "nav"} onClick={() => setSection("cases")}>◈ <span>Открытие кейсов</span></button>
        <button className={section === "inventory" ? "nav active" : "nav"} onClick={() => setSection("inventory")}>▦ <span>Мой инвентарь</span><b>{inventory.getAll().length}</b></button>
        <div className="sidebar-bottom">
          <div className="online-dot"><i /> CS2 SKIN SIMULATOR</div>
          <button className="ad-button" onClick={showAd}>Посмотреть рекламу</button>
          <p>ВИРТУАЛЬНЫЕ ПРЕДМЕТЫ · НЕ ДЛЯ ПРОДАЖИ</p>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div><span>SKINBRO</span><i>/</i> {section === "cases" ? "CASE OPENING" : "INVENTORY"}</div>
          <div className="status"><i /> ONLINE</div>
        </header>

        <section className="hero">
          <div>
            <div className="eyebrow">COUNTER-STRIKE 2 · SKIN SIMULATOR</div>
            <h1>{section === "cases" ? "ОТКРЫВАЙ КЕЙСЫ." : "ТВОЙ ИНВЕНТАРЬ."}<br/><em>СОБИРАЙ КОЛЛЕКЦИЮ.</em></h1>
            <p>Открывай контейнеры, получай случайные предметы и собирай собственный инвентарь CS2.</p>
          </div>
          <div className="hero-stat"><strong>{inventory.getAll().length}</strong><span>ПРЕДМЕТОВ</span></div>
        </section>

        <div className="notice"><span>●</span> {notice}</div>

        {section === "cases" ? (
          <>
            <div className="section-head">
              <div><h2>ВЫБЕРИ КЕЙС</h2><p>Добавь контейнер в инвентарь, затем открой его.</p></div>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Поиск кейса..." />
            </div>
            <div className="item-grid">
              {cases.map((item) => (
                <article className="item-card" key={item.id}>
                  <div className="item-image"><img src={item.getImageUrl()} alt={item.name} loading="lazy" /></div>
                  <div className="item-name">{item.name}</div>
                  <div className="item-meta">CONTAINER</div>
                  <button className="primary-button" onClick={() => addCase(item.id)}>Добавить кейс</button>
                </article>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="section-head">
              <div><h2>МОЙ ИНВЕНТАРЬ</h2><p>Твои кейсы и полученные предметы сохраняются автоматически.</p></div>
              <button className="clear-button" onClick={clearInventory}>Очистить инвентарь</button>
            </div>
            {ownedCases.length > 0 && <><h3 className="subhead">КЕЙСЫ · {ownedCases.length}</h3><div className="item-grid">
              {ownedCases.map((item) => <article className="item-card" key={item.uid}>
                <div className="item-image"><img src={item.getImageUrl()} alt={item.name} loading="lazy" /></div>
                <div className="item-name">{item.name}</div>
                <div className="item-meta">КОНТЕЙНЕР</div>
                <button className="primary-button" disabled={opening} onClick={() => openCase(item.uid)}>{opening ? "ОТКРЫВАЕМ..." : "Открыть кейс"}</button>
              </article>)}
            </div></>}
            {ownedItems.length > 0 && <><h3 className="subhead">ПРЕДМЕТЫ · {ownedItems.length}</h3><div className="item-grid">
              {ownedItems.map((item) => <article className="item-card" key={item.uid}>
                <div className="item-image"><img src={item.getImageUrl()} alt={item.name} loading="lazy" /></div>
                <div className="item-name">{item.name}</div>
                <div className="item-meta">{item.type}</div>
              </article>)}
            </div></>}
            {inventory.getAll().length === 0 && <div className="empty"><strong>ИНВЕНТАРЬ ПОКА ПУСТ</strong><p>Перейди в открытие кейсов и добавь первый контейнер.</p><button className="primary-button" onClick={() => setSection("cases")}>Выбрать кейс</button></div>}
          </>
        )}

        {lastDrop !== undefined && <div className="drop-toast">ПОСЛЕДНИЙ ДРОП: {CS2Economy.getById(lastDrop).name}</div>}
        <footer>CS2 SKIN SIMULATOR · НЕОФИЦИАЛЬНЫЙ ФАН-ПРОЕКТ · НЕ СВЯЗАН С VALVE</footer>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
