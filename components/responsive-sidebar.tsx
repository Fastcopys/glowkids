"use client";

import { useId, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";

type ResponsiveSidebarProps = {
  className: string;
  children: ReactNode;
};

export function ResponsiveSidebar({ className, children }: ResponsiveSidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const sidebarId = useId();
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  function closeMenu() {
    setIsOpen(false);
    menuButtonRef.current?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && isOpen) closeMenu();
  }

  function handleSidebarClick(event: MouseEvent<HTMLElement>) {
    if (event.target instanceof Element && event.target.closest("a, button[type='submit']")) {
      setIsOpen(false);
    }
  }

  return (
    <>
      <button
        ref={menuButtonRef}
        className="dashboard-menu-toggle"
        type="button"
        aria-controls={sidebarId}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Cerrar menú de navegación" : "Abrir menú de navegación"}
        onClick={() => setIsOpen((open) => !open)}
        onKeyDown={handleKeyDown}
      >
        <span className="dashboard-menu-icon" aria-hidden="true"><span /><span /><span /></span>
        <span>Menú</span>
      </button>
      {isOpen && (
        <button
          className="dashboard-menu-backdrop"
          type="button"
          aria-label="Cerrar menú de navegación"
          onClick={closeMenu}
        />
      )}
      <aside
        id={sidebarId}
        className={`${className}${isOpen ? " is-open" : ""}`}
        tabIndex={-1}
        onClick={handleSidebarClick}
        onKeyDown={handleKeyDown}
      >
        {children}
      </aside>
    </>
  );
}
