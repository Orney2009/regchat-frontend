import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { installFakeServer } from "./test/fakeServer";
import { renderApp } from "./test/renderApp";

// RegChat est un outil privé : toute mention laissant croire à un service de
// l'État, ou à un autre nom de produit, peut tromper l'utilisateur.
const FAUSSES_MENTIONS =
  /urbanplan|urbanassist|urban assistant|urban ai|government|gouvernement|portail national|minist[èe]re|plateforme officielle|services gouvernementaux|institutional/i;

const textesAffiches = () => [
  document.body.textContent,
  ...Array.from(document.querySelectorAll("img[alt]"), (img) => img.alt),
  ...Array.from(document.querySelectorAll("[placeholder]"), (el) => el.placeholder),
];

const verifierMarque = async (path) => {
  installFakeServer();
  await renderApp(path);
  expect((await screen.findAllByText(/regchat/i)).length).toBeGreaterThan(0);

  const fausses = textesAffiches().filter((texte) => FAUSSES_MENTIONS.test(texte));
  expect(fausses.map((texte) => texte.match(FAUSSES_MENTIONS)[0])).toEqual([]);
};

describe("Marque RegChat", () => {
  it("l'accueil ne se présente pas comme un service de l'État", async () => {
    await verifierMarque("/");
  });

  it("l'inscription ne se présente pas comme un service de l'État", async () => {
    await verifierMarque("/signup");
  });

  it("le chat ne se présente pas sous un autre nom", async () => {
    await verifierMarque("/chat");
  });

  it("les textes réglementaires ne se présentent pas comme un service de l'État", async () => {
    await verifierMarque("/regulations");
  });
});
