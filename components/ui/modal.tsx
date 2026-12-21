"use client";

import { X } from "@phosphor-icons/react";
import { useEffect, useId, useRef } from "react";

/**
 * Accessible modal built on the native <dialog>: focus trap, Esc to close and
 * inert background come from the platform. Click on the backdrop closes it.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  eyebrow,
  size = "md",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  eyebrow?: string;
  size?: "md" | "lg";
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (open && !node.open) node.showModal();
    if (!open && node.open) node.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="modal modal-form"
      data-size={size}
      onClose={onClose}
      onMouseDown={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      {open ? (
        <>
          <header className="modal-head">
            <div className="min-w-0">
              {eyebrow ? <p className="eyebrow mb-2">{eyebrow}</p> : null}
              <h2 id={titleId} className="text-[22px] leading-tight">
                {title}
              </h2>
              {description ? (
                <p className="mt-1.5 text-sm leading-6 text-text-muted">{description}</p>
              ) : null}
            </div>
            <button type="button" className="icon-btn shrink-0" aria-label="Close" onClick={onClose}>
              <X size={18} aria-hidden="true" />
            </button>
          </header>
          <div className="modal-body">{children}</div>
        </>
      ) : null}
    </dialog>
  );
}
