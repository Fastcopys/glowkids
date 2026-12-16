"use client";

import { ReactNode, useEffect, useId, useRef, useState } from "react";

export function AdminDialog({
  buttonLabel,
  title,
  children,
}: {
  buttonLabel: string;
  title: string;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const titleId = useId();
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function close() {
    setOpen(false);
  }

  return (
    <>
      <button className="button button-small" type="button" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(true)}>
        {buttonLabel}
      </button>
      {open && (
        <div className="admin-form-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) close();
        }}>
          <section className="admin-panel admin-form-panel" id={panelId} role="dialog" aria-modal="true" aria-labelledby={titleId}>
            <div className="admin-panel-heading">
              <h2 id={titleId}>{title}</h2>
              <button ref={closeButtonRef} className="admin-close-form" type="button" onClick={close}>Cerrar ×</button>
            </div>
            {children(close)}
          </section>
        </div>
      )}
    </>
  );
}
