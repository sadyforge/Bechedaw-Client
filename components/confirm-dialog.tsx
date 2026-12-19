"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";

type Props = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  confirmDisabled?: boolean;
  children?: ReactNode;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
};

/** shadcn/ui-style alert dialog using the project's existing design tokens. */
export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  loading = false,
  confirmDisabled = false,
  children,
  onConfirm,
  onOpenChange
}: Props) {
  const contentRef = useRef<HTMLDivElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const changeRef = useRef(onOpenChange);
  changeRef.current = onOpenChange;

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    confirmRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        changeRef.current(false);
        return;
      }
      if (event.key !== "Tab" || !contentRef.current) return;
      const focusable = Array.from(contentRef.current.querySelectorAll<HTMLElement>("button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex='-1'])"));
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="dialogOverlay" onMouseDown={(event) => { if (event.target === event.currentTarget) changeRef.current(false); }}>
      <div className="dialogContent" ref={contentRef} role="alertdialog" aria-modal="true" aria-labelledby="confirm-dialog-title" aria-describedby="confirm-dialog-description">
        <div className="dialogHeader">
          <h3 className="dialogTitle" id="confirm-dialog-title">{title}</h3>
          <p className="dialogDescription" id="confirm-dialog-description">{description}</p>
        </div>
        {children}
        <div className="dialogFooter">
          <button className="outlineButton" type="button" disabled={loading} onClick={() => changeRef.current(false)}>{cancelLabel}</button>
          <button className={destructive ? "button dialogDestructive" : "button"} type="button" ref={confirmRef} disabled={loading || confirmDisabled} onClick={onConfirm}>{loading ? "Working..." : confirmLabel}</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
