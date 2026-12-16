import { useEffect, useRef } from "react";
import HomeTopNav from "../sections/home/HomeTopNav";

/**
 * Carte centrée des pages d'authentification secondaires, au style de la page de connexion.
 * Quand `step` change, le focus passe sur le titre : sans cela, le contenu remplacé
 * emporte le focus et un lecteur d'écran n'annonce pas le nouvel état.
 */
const AuthCard = ({ title, subtitle, subtitleId, step, children }) => {
  const titleRef = useRef(null);
  const previousStep = useRef(step);

  useEffect(() => {
    if (previousStep.current !== step) {
      previousStep.current = step;
      titleRef.current?.focus();
    }
  }, [step]);

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface font-body-md">
      <HomeTopNav />

      <main className="flex flex-1 items-center justify-center bg-surface pattern-overlay px-gutter py-xl">
        <section className="w-full max-w-[520px]">
          <div className="relative overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest p-xl shadow-sm">
            <div className="absolute top-0 left-0 h-1 w-full bg-secondary" />
            <div className="beninese-pattern absolute inset-0 pointer-events-none" />

            <div className="relative z-10">
              <div className="mb-xl space-y-xs">
                <h2 className="font-h2 text-h2 text-primary outline-none" ref={titleRef} tabIndex={-1}>
                  {title}
                </h2>
                {subtitle ? (
                  <p className="font-body-md text-body-md text-on-surface-variant" id={subtitleId}>
                    {subtitle}
                  </p>
                ) : null}
              </div>
              {children}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export const AuthAlert = ({ id, children }) => (
  <div
    id={id}
    className="rounded-lg border border-error/20 bg-error-container px-md py-sm text-sm text-on-error-container"
    role="alert"
  >
    {children}
  </div>
);

/** Encadré de confirmation ; `announce={false}` quand il est déjà dans une zone `role="status"`. */
export const AuthNotice = ({ announce = true, children }) => (
  <div
    className="rounded-lg border border-secondary/30 bg-secondary/5 px-md py-sm text-sm text-on-surface"
    role={announce ? "status" : undefined}
  >
    {children}
  </div>
);

export const authInputClassName =
  "w-full rounded-lg border border-outline-variant bg-surface-bright py-md px-md font-body-md outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20";

export const authLabelClassName = "font-label-bold text-label-bold text-on-surface-variant";

export const authSubmitClassName =
  "flex w-full items-center justify-center gap-sm rounded-lg bg-primary py-md font-label-bold text-label-bold text-on-primary shadow-sm transition-all hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60";

export const authLinkClassName = "font-body-md text-body-md text-secondary hover:underline";

export default AuthCard;
