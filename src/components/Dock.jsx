import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { PAGES } from "../routeManifest.js";

// Wraps SPA navigation in the View Transitions API when the browser
// supports it (same-document transitions — works regardless of MPA vs
// SPA, unlike the cross-document meta-tag version used on the static
// export). Falls back to a plain navigate() silently otherwise.
function navigateWithTransition(navigate, to) {
  if (document.startViewTransition) {
    document.startViewTransition(() => {
      navigate(to);
    });
  } else {
    navigate(to);
  }
}

// Replaces the old always-open bottom dock (which kept getting sat on
// top of by page footers, and by whatever else is on screen) with a
// single small trigger pinned in the top-right corner. It opens a
// dropdown list on click and otherwise takes up almost no room —
// nothing is permanently floating over page content.
export default function Dock() {
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  const current = PAGES.find((p) => p.path === location.pathname);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    }
    function onKey(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Close automatically on route change.
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  function go(path) {
    setOpen(false);
    if (location.pathname !== path) navigateWithTransition(navigate, path);
  }

  return (
    <div className="rf-pageswitch" ref={rootRef}>
      <button
        type="button"
        className="rf-pageswitch-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          apps
        </span>
        {current ? current.label : "Pages"}
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          {open ? "expand_less" : "expand_more"}
        </span>
      </button>

      {open && (
        <nav className="rf-pageswitch-menu" aria-label="Prototype pages" role="menu">
          {PAGES.map((p) => (
            <a
              key={p.path}
              href={p.path}
              role="menuitem"
              aria-current={location.pathname === p.path ? "page" : undefined}
              onClick={(e) => {
                e.preventDefault();
                go(p.path);
              }}
            >
              {p.label}
            </a>
          ))}
        </nav>
      )}
    </div>
  );
}
