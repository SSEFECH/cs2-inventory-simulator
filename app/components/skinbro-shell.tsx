/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Ian Lucas. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { NavLink } from "react-router";
import clsx from "clsx";
import { Logo } from "~/components/logo";

const sections = [
  { to: "/", label: "Инвентарь", icon: "▦", end: true },
  { to: "/craft", label: "Мастерская", icon: "⚒" },
  { to: "/loadout", label: "Экипировка", icon: "◈" },
  { to: "/community", label: "Сообщество", icon: "◎" }
];

export function SkinbroShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="skinbro-layout">
      <aside className="skinbro-sidebar">
        <NavLink to="/" className="skinbro-brand" aria-label="На главную">
          <span className="skinbro-brand-mark">S</span>
          <span>SKIN<span className="skinbro-brand-accent">BRO</span></span>
        </NavLink>

        <div className="skinbro-sidebar-caption">МЕНЮ</div>
        <nav className="skinbro-nav" aria-label="Основная навигация">
          {sections.map(({ to, label, icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                clsx("skinbro-nav-link", isActive && "is-active")
              }
            >
              <span className="skinbro-nav-icon" aria-hidden="true">{icon}</span>
              <span>{label}</span>
              {to === "/" && <span className="skinbro-nav-dot" />}
            </NavLink>
          ))}
        </nav>

        <div className="skinbro-sidebar-bottom">
          <div className="skinbro-online"><span />Симулятор CS2</div>
          <NavLink to="/settings" className="skinbro-settings-link">
            <span aria-hidden="true">⚙</span> Настройки
          </NavLink>
          <div className="skinbro-sidebar-note">ТВОЯ КОЛЛЕКЦИЯ. ТВОИ ПРАВИЛА.</div>
        </div>
      </aside>

      <main className="skinbro-main">
        <div className="skinbro-topline">
          <div className="skinbro-breadcrumb"><span>SKINBRO</span><i>/</i> INVENTORY</div>
          <div className="skinbro-topline-status"><span /> ВСЁ РАБОТАЕТ</div>
        </div>
        {children}
      </main>
    </div>
  );
}
