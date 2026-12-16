import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { installFakeServer } from "../test/fakeServer";
import { renderApp } from "../test/renderApp";

describe("Pied de page de l'accueil", () => {
  it("ne propose aucun lien qui ne mène nulle part", async () => {
    installFakeServer();
    await renderApp("/");

    const footer = screen.getByRole("contentinfo");
    const liensMorts = within(footer)
      .queryAllByRole("link")
      .filter((lien) => ["", "#"].includes(lien.getAttribute("href") ?? ""));

    expect(liensMorts.map((lien) => lien.textContent.trim())).toEqual([]);
  });
});
