import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { installFakeServer } from "./test/fakeServer";
import { renderApp } from "./test/renderApp";

// RegChat est un outil privé : toute mention laissant croire à un service de
// l'État, ou à un autre nom de produit, peut tromper l'utilisateur. Des racines
// plutôt que des formes exactes, pour attraper accords et traductions.
const FAUSSES_MENTIONS =
  /urbanplan|urban ?assist|urban ai|gouvern|government|portail national|minist[èe]r|ministry|institution|officiel|official/i;

// Citer le Journal officiel comme source des textes est légitime : c'est là
// que la réglementation est publiée.
const MENTIONS_LEGITIMES = /journal officiel/gi;

const textesAffiches = () => [
  document.body.textContent,
  ...Array.from(document.querySelectorAll("img[alt]"), (img) => img.alt),
  ...Array.from(document.querySelectorAll("[placeholder]"), (el) => el.placeholder),
];

const verifierMarque = async (path) => {
  installFakeServer();
  await renderApp(path);
  expect((await screen.findAllByText(/regchat/i)).length).toBeGreaterThan(0);

  const fausses = textesAffiches()
    .map((texte) => texte.replace(MENTIONS_LEGITIMES, ""))
    .filter((texte) => FAUSSES_MENTIONS.test(texte));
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
