import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { installFakeServer } from "./test/fakeServer";
import { ALL_PAGES } from "./test/pages";
import { renderApp } from "./test/renderApp";

const estMort = (lien) => {
  const href = lien.getAttribute("href")?.trim() ?? "";
  if (href === "" || href.startsWith("#") || href.toLowerCase().startsWith("javascript:")) {
    return true;
  }
  // Une route inconnue ne lève aucune erreur : la route « * » renvoie à l'accueil.
  return href.startsWith("/") && !ALL_PAGES.includes(new URL(href, "http://x").pathname);
};

describe("Liens", () => {
  it.each(ALL_PAGES)("%s ne propose aucun lien qui ne mène nulle part", async (path) => {
    installFakeServer();
    await renderApp(path);
    await screen.findAllByText(/regchat/i);

    // Un <a> sans href n'a pas le rôle « link » : on lit donc tous les <a>.
    const liensMorts = Array.from(document.querySelectorAll("a")).filter(estMort);
    expect(liensMorts.map((lien) => lien.textContent.trim())).toEqual([]);
  });
});
