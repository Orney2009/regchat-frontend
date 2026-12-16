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
