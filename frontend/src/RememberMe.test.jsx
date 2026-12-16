import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { buildSession, installFakeSupabase } from "./test/fakeSupabase";
import { ALICE, chatInput, logIn, logInAsAlice, renderApp } from "./test/renderApp";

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

const BOB = { email: "bob@exemple.bj", password: "motdepasse-bob" };

// Chaque onglet a son propre sessionStorage ; le localStorage est commun.
const leaveTab = () => {
  const tabStorage = { ...window.sessionStorage };
  window.sessionStorage.clear();
  return tabStorage;
};

const returnToTab = (tabStorage) => {
  window.sessionStorage.clear();
  for (const [key, value] of Object.entries(tabStorage)) {
    window.sessionStorage.setItem(key, value);
  }
};

describe("Se souvenir de moi, avec plusieurs onglets", () => {
  it("une connexion durable dans un autre onglet ne remplace pas la session de cet onglet", async () => {
    await logInAsAlice({ remember: false });
    const aliceTab = leaveTab();

    installFakeSupabase({ accounts: { [ALICE.email]: ALICE, [BOB.email]: BOB } });
    const user = await renderApp("/login");
    await logIn(user, BOB);
    await chatInput();

    returnToTab(aliceTab);
    await renderApp("/chat");

    const sidebar = screen.getByRole("complementary");
    expect(await within(sidebar).findByText(ALICE.email)).toBeInTheDocument();
  });

  it("se déconnecter dans un onglet temporaire laisse la session durable des autres onglets", async () => {
    await logInAsAlice({ remember: false });
    const aliceTab = leaveTab();

    installFakeSupabase({ accounts: { [ALICE.email]: ALICE, [BOB.email]: BOB } });
    const user = await renderApp("/login");
    await logIn(user, BOB);
    await chatInput();
    leaveTab();

    returnToTab(aliceTab);
    const aliceUser = await renderApp("/chat");
    await aliceUser.click(
      await within(screen.getByRole("complementary")).findByRole("button", {
        name: "Se déconnecter",
      }),
    );
    await within(await screen.findByRole("banner")).findByRole("link", { name: "Se connecter" });

    leaveTab();
    await renderApp("/chat");
    expect(
      await within(screen.getByRole("complementary")).findByText(BOB.email),
    ).toBeInTheDocument();
  });

  it("une connexion annoncée par un autre onglet ne change pas l'utilisateur d'un onglet temporaire", async () => {
    await logInAsAlice({ remember: false });

    await broadcastFromOtherTab("SIGNED_IN", buildSession({ id: "id-bob", email: BOB.email }));

    const sidebar = screen.getByRole("complementary");
    expect(within(sidebar).getByText(ALICE.email)).toBeInTheDocument();
    expect(within(sidebar).queryByText(BOB.email)).not.toBeInTheDocument();
  });

  it("une déconnexion annoncée par un onglet temporaire ne déconnecte pas un onglet durable", async () => {
    await logInAsAlice({ remember: true });

    await broadcastFromOtherTab("SIGNED_OUT", null);

    const sidebar = screen.getByRole("complementary");
    expect(within(sidebar).getByText(ALICE.email)).toBeInTheDocument();
  });
});

// auth-js annonce les changements de session aux autres onglets sur un
// BroadcastChannel portant le nom de la clé de stockage.
const broadcastFromOtherTab = async (event, session) => {
  const otherTab = new BroadcastChannel("regchat.auth.session");
  otherTab.postMessage({ event, session });
  otherTab.close();
  await new Promise((resolve) => setTimeout(resolve, 50));
};
