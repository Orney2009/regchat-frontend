import { useEffect, useId, useRef, useState } from "react";
import logo from "../../assets/logo.png";
import { SIDE_NAV_CLASSES, SideNavContent } from "./SideNavBar";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** En-tête compact des écrans étroits, qui ouvre la navigation latérale en panneau. */
const MobileNav = ({ activeLabel = null }) => {
  const [isOpen, setIsOpen] = useState(false);
  const toggleRef = useRef(null);
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const panelId = useId();

  useEffect(() => {
    if (isOpen) closeRef.current?.focus();
  }, [isOpen]);

  const close = () => {
    setIsOpen(false);
    // Sans cela le focus retomberait sur <body> une fois le panneau retiré du DOM.
    toggleRef.current?.focus();
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== "Tab") return;

    const focusables = [...panelRef.current.querySelectorAll(FOCUSABLE)];
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <>
      <header className="md:hidden flex items-center justify-between gap-3 border-b border-stone-200 bg-stone-50 px-4 py-2 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center gap-2">
          <img alt="" className="h-7 w-7 rounded-sm object-cover" src={logo} />
          <span className="text-base font-black text-primary dark:text-emerald-400">RegChat</span>
        </div>
        <button
          aria-controls={panelId}
          aria-expanded={isOpen}
          aria-label="Ouvrir le menu"
          className="flex h-11 w-11 items-center justify-center rounded-lg text-primary hover:bg-stone-100 dark:text-emerald-400 dark:hover:bg-stone-800"
          onClick={() => setIsOpen(true)}
          ref={toggleRef}
          type="button"
        >
          <span aria-hidden="true" className="material-symbols-outlined">
            menu
          </span>
        </button>
      </header>

      {isOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div aria-hidden="true" className="absolute inset-0 bg-stone-950/40" onClick={close} />
          <div
            aria-label="Menu"
            aria-modal="true"
            className={`${SIDE_NAV_CLASSES} relative flex h-full w-72 max-w-[85vw] overflow-y-auto shadow-xl`}
            id={panelId}
            onKeyDown={handleKeyDown}
            ref={panelRef}
            role="dialog"
          >
            <button
              aria-label="Fermer le menu"
              className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800"
              onClick={close}
              ref={closeRef}
              type="button"
            >
              <span aria-hidden="true" className="material-symbols-outlined">
                close
              </span>
            </button>
            <SideNavContent activeLabel={activeLabel} onNavigate={close} />
          </div>
        </div>
      )}
    </>
  );
};

export default MobileNav;
