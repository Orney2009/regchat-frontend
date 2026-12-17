import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { installFakeSupabase } from "./test/fakeSupabase";
import { chatInput, renderApp } from "./test/renderApp";

const QUESTION = "Distance minimale avec la limite séparative ?";

const askQuestion = async () => {
  const user = await renderApp("/chat");
  await user.type(await chatInput(), `${QUESTION}{Enter}`);
  await screen.findByText("Réponse de test.");
};

const chatRequestBody = (requests) => {
  const request = requests.find((r) => r.method === "POST" && r.path === "/api/v1/chat/");
  expect(request).toBeDefined();
  return request.body;
};

describe("Domaine réglementaire des questions", () => {
  it("cherche dans tous les domaines quand aucun n'est configuré", async () => {
    const { requests } = installFakeSupabase();

    await askQuestion();

    expect(chatRequestBody(requests)).toEqual({
      question: QUESTION,
      country: "BEN",
      threshold: 0.7,
      top_k: 4,
    });
  });

  it("cherche dans tous les domaines quand le domaine configuré est blanc", async () => {
    vi.stubEnv("VITE_CHAT_DOMAIN", "  ");
    const { requests } = installFakeSupabase();

    await askQuestion();

    expect(chatRequestBody(requests)).not.toHaveProperty("domain");
  });

  it("se limite au domaine configuré quand il y en a un", async () => {
    vi.stubEnv("VITE_CHAT_DOMAIN", "permis-construire");
    const { requests } = installFakeSupabase();

    await askQuestion();

    expect(chatRequestBody(requests).domain).toBe("permis-construire");
  });
});
