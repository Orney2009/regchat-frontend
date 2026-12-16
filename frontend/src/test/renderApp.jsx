import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";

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
