import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { installFakeSupabase } from "./fakeSupabase";

export const ALICE = { email: "alice@exemple.bj", password: "motdepasse-alice" };

/**
 * Monte l'application complète sur `path`, avec des modules rechargés : le client
 * Supabase est un singleton qui garderait sinon la session en mémoire, alors
 * qu'un vrai rechargement de page ne la retrouve que dans le stockage du navigateur.
 */
export const renderApp = async (path = "/login") => {
  cleanup();
  // Le client précédent garde sinon sa minuterie de rafraîchissement et son
  // BroadcastChannel (propriété interne d'auth-js, sans API publique pour le
  // fermer) actifs, et réagirait aux événements du nouveau.
  const { supabase: previousClient } = await import("../config/supabaseClient");
  await previousClient?.auth.stopAutoRefresh();
  previousClient?.auth.broadcastChannel?.close();
  vi.resetModules();
  const { default: App } = await import("../App.jsx");
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return user;
};

export const logIn = async (user, { email, password }) => {
  await user.type(await screen.findByLabelText("Adresse Email"), email);
  await user.type(screen.getByLabelText("Mot de passe"), password);
  await user.click(screen.getByRole("button", { name: /se connecter/i }));
};

export const chatInput = () => screen.findByPlaceholderText(/urban regulations/i);

/**
 * Attend le lien « Se connecter » de l'en-tête de l'accueil. Les pages de
 * l'application ont aussi un en-tête (mobile) : on réessaie tant que l'accueil
 * n'a pas remplacé la page de départ.
 */
export const findHomeLoginLink = () =>
  waitFor(() => within(screen.getByRole("banner")).getByRole("link", { name: "Se connecter" }));

/**
 * Connecte ALICE depuis /login et attend le chat. `remember` règle la case
 * « Se souvenir de moi » (laissée par défaut si absent) ; les autres options
 * configurent le faux serveur. Renvoie le journal des requêtes.
 */
export const logInAsAlice = async ({ remember, ...serverOptions } = {}) => {
  const network = installFakeSupabase({ accounts: { [ALICE.email]: ALICE }, ...serverOptions });
  const user = await renderApp("/login");
  const checkbox = await screen.findByRole("checkbox", { name: "Se souvenir de moi" });
  if (remember !== undefined && checkbox.checked !== remember) {
    await user.click(checkbox);
  }
  await logIn(user, ALICE);
  await chatInput();
  return network;
};
