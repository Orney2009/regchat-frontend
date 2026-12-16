import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { installFakeSupabase } from "./test/fakeSupabase";
import { chatInput, logIn, renderApp } from "./test/renderApp";

const ALICE = { email: "alice@exemple.bj", password: "motdepasse-alice" };

const logInAsAlice = async ({ remember }) => {
  installFakeSupabase({ accounts: { [ALICE.email]: ALICE } });
  const user = await renderApp("/login");
  const checkbox = await screen.findByRole("checkbox", { name: "Se souvenir de moi" });
  if (checkbox.checked !== remember) {
    await user.click(checkbox);
  }
  await logIn(user, ALICE);
  await chatInput();
};

// Fermer le navigateur perd le sessionStorage de l'onglet, pas le localStorage.
const closeBrowser = () => window.sessionStorage.clear();

const expectLoggedIn = async () => {
  await renderApp("/login");
  expect(await chatInput()).toBeInTheDocument();
};

const expectLoggedOut = async () => {
  await renderApp("/login");
  expect(await screen.findByRole("heading", { name: "Connexion" })).toBeInTheDocument();
};

describe("Se souvenir de moi", () => {
  it("est coché par défaut", async () => {
    installFakeSupabase();
    await renderApp("/login");

    expect(await screen.findByRole("checkbox", { name: "Se souvenir de moi" })).toBeChecked();
  });

  it("coché : la session survit à la fermeture du navigateur", async () => {
    await logInAsAlice({ remember: true });

    closeBrowser();

    await expectLoggedIn();
  });

  it("décoché : la session tient le temps de l'onglet", async () => {
    await logInAsAlice({ remember: false });

    await expectLoggedIn();
  });

  it("décoché : la session disparaît à la fermeture du navigateur", async () => {
    await logInAsAlice({ remember: false });

    closeBrowser();

    await expectLoggedOut();
  });

  it("cocher la case à la connexion suivante rend la session à nouveau durable", async () => {
    await logInAsAlice({ remember: false });
    closeBrowser();
    await logInAsAlice({ remember: true });

    closeBrowser();

    await expectLoggedIn();
  });

  it("décocher la case à la connexion suivante rend la session à nouveau temporaire", async () => {
    await logInAsAlice({ remember: true });
    const user = await renderApp("/chat");
    await user.click(
      await within(screen.getByRole("complementary")).findByRole("button", {
        name: "Se déconnecter",
      }),
    );
    await within(await screen.findByRole("banner")).findByRole("link", { name: "Se connecter" });

    await logInAsAlice({ remember: false });
    closeBrowser();

    await expectLoggedOut();
  });
});
