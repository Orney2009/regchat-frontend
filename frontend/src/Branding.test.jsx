import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { installFakeServer } from "./test/fakeServer";
import { ALL_PAGES } from "./test/pages";
import { renderApp } from "./test/renderApp";

// RegChat est un outil privé : toute mention laissant croire à un service de
// l'État, ou à un autre nom de produit, peut tromper l'utilisateur. Des racines
// plutôt que des formes exactes, pour attraper accords et traductions.
const FAUSSES_MENTIONS =
  /urbanplan|urban ?assist|urban ai|gouvern|government|portail national|minist[èe]r|ministry|institution|officiel|official/i;

// Citer le Journal officiel comme source des textes est légitime : c'est là
// que la réglementation est publiée.
const MENTIONS_LEGITIMES = /journal officiel/gi;

// textContent colle les textes de deux éléments voisins (« Urban » et « AI »
// deviendraient « UrbanAI ») : on sépare chaque nœud texte par une espace.
const texteDeLaPage = () => {
  const parcours = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const morceaux = [];
  while (parcours.nextNode()) {
    morceaux.push(parcours.currentNode.textContent);
  }
  return morceaux.join(" ");
};

const textesAffiches = () => [
  texteDeLaPage(),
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
  it.each(ALL_PAGES)("%s ne se présente ni comme un service de l'État, ni sous un autre nom", async (path) => {
    await verifierMarque(path);
  });
});

describe("Assistant du chat", () => {
  it("signe ses messages RegChat", async () => {
    installFakeServer();
    await renderApp("/chat");

    expect(await screen.findByText(/^RegChat •/)).toBeInTheDocument();
  });
});

describe("Textes réglementaires", () => {
  it("ne garantissent pas une conformité que rien ne vérifie", async () => {
    installFakeServer();
    await renderApp("/regulations");

    expect(await screen.findByText(/vérifiez toujours la version en vigueur/i)).toBeInTheDocument();
    expect(screen.queryByText(/garanti|conformes? aux publications/i)).toBeNull();
  });
});
