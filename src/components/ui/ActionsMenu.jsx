import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";

const MENU_WIDTH = 220;

/**
 * "More" (⋯) button that opens a menu of row actions. The menu is fixed to the
 * viewport so the table's scroll container cannot clip it.
 * items: [{ label, to?, onClick?, tone?: "danger" | "primary", disabled?, title?, divider? }]
 */
export function ActionsMenu({ label = "Actions", items }) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const menuId = useId();

  function place() {
    const box = buttonRef.current?.getBoundingClientRect();
    if (!box) return;
    const left = Math.max(8, Math.min(box.right - MENU_WIDTH, window.innerWidth - MENU_WIDTH - 8));
    const below = box.bottom + 6;
    const estimated = items.length * 40 + 16;
    const top = below + estimated > window.innerHeight ? Math.max(8, box.top - estimated - 6) : below;
    setPosition({ top, left });
  }

  function toggle() {
    if (!open) place();
    setOpen((value) => !value);
  }

  useEffect(() => {
    if (!open) return undefined;
    menuRef.current?.querySelector('[role="menuitem"]:not([aria-disabled="true"])')?.focus();
    function onPointer(event) {
      if (menuRef.current?.contains(event.target) || buttonRef.current?.contains(event.target)) return;
      setOpen(false);
    }
    function onKey(event) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
        return;
      }
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      const entries = [...(menuRef.current?.querySelectorAll('[role="menuitem"]:not([aria-disabled="true"])') || [])];
      if (!entries.length) return;
      event.preventDefault();
      const index = entries.indexOf(document.activeElement);
      const next = event.key === "ArrowDown" ? (index + 1) % entries.length : (index - 1 + entries.length) % entries.length;
      entries[next].focus();
    }
    function onScroll() {
      setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onScroll);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open]);

  function choose(item, event) {
    if (item.disabled) {
      event.preventDefault();
      return;
    }
    setOpen(false);
    item.onClick?.();
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`more-btn${open ? " is-open" : ""}`}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={toggle}
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </button>
      {open ? (
        <div
          ref={menuRef}
          id={menuId}
          className="menu"
          role="menu"
          aria-label={label}
          style={{ top: position.top, left: position.left, width: MENU_WIDTH }}
        >
          {items.map((item) => {
            const className = `menu__item${item.tone ? ` menu__item--${item.tone}` : ""}${item.divider ? " menu__item--divided" : ""}`;
            const common = {
              role: "menuitem",
              tabIndex: -1,
              className,
              title: item.title,
              "aria-disabled": item.disabled || undefined,
            };
            return item.to && !item.disabled ? (
              <Link key={item.label} to={item.to} {...common} onClick={(event) => choose(item, event)}>
                {item.icon}
                {item.label}
              </Link>
            ) : (
              <button key={item.label} type="button" {...common} onClick={(event) => choose(item, event)}>
                {item.icon}
                {item.label}
              </button>
            );
          })}
        </div>
      ) : null}
    </>
  );
}
