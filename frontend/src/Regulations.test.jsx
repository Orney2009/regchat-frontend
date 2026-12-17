import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { installFakeServer } from "./test/fakeServer";
import { renderApp } from "./test/renderApp";

const regulation = (overrides) => ({
  id: overrides.title,
  doc_type: "loi",
  domain: "Urbanisme",
  description: "Assemblée nationale",
  enacted_date: "2020-01-01",
  url: "https://stockage.test/texte.pdf?token=signe",
  ...overrides,
});

const REGULATIONS = [
  regulation({
    title: "Loi portant code foncier et domanial",
    domain: "Foncier",
    enacted_date: "2021-03-03",
  }),
  regulation({ title: "Loi-cadre sur l'environnement", domain: "Environnement" }),
  regulation({ title: "Loi relative à la décentralisation", url: null }),
  regulation({ title: "Décret fixant les règles d'urbanisme", doc_type: "decret" }),
];

const openRegulations = async (regulations = REGULATIONS) => {
  installFakeServer({ regulations });
  const user = await renderApp("/regulations");
  await screen.findByRole("heading", { name: regulations[0].title });
  return user;
};

const cardTitles = () =>
  screen
    .queryAllByRole("article")
    .map((article) => within(article).getByRole("heading").textContent);

const card = (title) => screen.getByRole("article", { name: title });

describe("Répertoire réglementaire", () => {
  it("ne montre que des contenus issus de l'API, sans texte de maquette", async () => {
    await openRegulations();

    for (const text of [
      /Décret N° 2021-393/,
      /Mise à jour majeure/i,
      /Zonage Cotonou/,
      /Loi 2013-01/,
      /Permis de construire/,
      /12 Mai 2024/,
      /Dernière mise à jour/i,
    ]) {
      expect(screen.queryByText(text)).not.toBeInTheDocument();
    }
    expect(screen.queryByRole("button", { name: /Consulter le texte/i })).not.toBeInTheDocument();
  });

  it("affiche la date d'adoption de chaque texte", async () => {
    await openRegulations();

    expect(card("Loi portant code foncier et domanial")).toHaveTextContent("Adopté le 3 mars 2021");
  });

  it("n'affiche pas de date d'adoption illisible", async () => {
    installFakeServer({ regulations: [regulation({ title: "Loi datée", enacted_date: "pas une date" })] });
    await renderApp("/regulations");

    expect(await screen.findByRole("article", { name: "Loi datée" })).not.toHaveTextContent("Adopté le");
  });

  it("filtre les textes de l'onglet actif à mesure de la saisie, sans tenir compte des accents", async () => {
    const user = await openRegulations();

    await user.type(screen.getByRole("searchbox", { name: "Recherche juridique" }), "decentralisation");

    expect(cardTitles()).toEqual(["Loi relative à la décentralisation"]);
    expect(screen.getByRole("status")).toHaveTextContent("1 texte");
  });

  it("cherche aussi dans le domaine et l'autorité émettrice", async () => {
    const user = await openRegulations();
    const search = screen.getByRole("searchbox", { name: "Recherche juridique" });

    await user.type(search, "foncier");
    expect(cardTitles()).toEqual(["Loi portant code foncier et domanial"]);

    await user.clear(search);
    await user.type(search, "assemblée");
    expect(cardTitles()).toHaveLength(3);
  });

  it("garde la recherche en changeant d'onglet", async () => {
    const user = await openRegulations();

    await user.type(screen.getByRole("searchbox", { name: "Recherche juridique" }), "urbanisme");
    await user.click(screen.getByRole("button", { name: "Décrets" }));

    expect(cardTitles()).toEqual(["Décret fixant les règles d'urbanisme"]);
  });

  it("revient à la première page quand la recherche change", async () => {
    const laws = Array.from({ length: 7 }, (_, i) => regulation({ title: `Loi n° ${i + 1}` }));
    const user = await openRegulations(laws);

    await user.click(screen.getByRole("button", { name: "2" }));
    expect(cardTitles()).toEqual(["Loi n° 6", "Loi n° 7"]);

    await user.type(screen.getByRole("searchbox", { name: "Recherche juridique" }), "n° 3");

    expect(cardTitles()).toEqual(["Loi n° 3"]);
  });

  it("indique qu'aucun texte ne correspond à la recherche", async () => {
    const user = await openRegulations();

    await user.type(screen.getByRole("searchbox", { name: "Recherche juridique" }), "zonage");

    expect(cardTitles()).toEqual([]);
    expect(screen.getByRole("status")).toHaveTextContent("Aucun texte ne correspond à « zonage ».");
  });

  it("signale l'onglet actif aux technologies d'assistance", async () => {
    const user = await openRegulations();

    expect(screen.getByRole("button", { name: "Lois" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Décrets" }));

    expect(screen.getByRole("button", { name: "Décrets" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Lois" })).toHaveAttribute("aria-pressed", "false");
  });

  it("range circulaires, normes, guides, autres types et types absents dans l'onglet « Autres »", async () => {
    const others = ["circulaire", "norme", "guide", "autre", ""].map((docType) =>
      regulation({ title: `Texte de type ${docType}`, doc_type: docType }),
    );
    const user = await openRegulations([REGULATIONS[0], ...others]);

    await user.click(screen.getByRole("button", { name: "Autres" }));

    expect(cardTitles()).toEqual(others.map((other) => other.title));
  });

  it("indique qu'un onglet ne contient aucun texte", async () => {
    const user = await openRegulations();

    await user.click(screen.getByRole("button", { name: "Arrêtés" }));

    expect(screen.getByRole("status")).toHaveTextContent("Aucun texte dans cette catégorie.");
  });

  it.each([
    ["le serveur échoue", { failingRequests: ["GET /api/v1/regulations/"] }],
    ["le réseau est coupé", { unreachable: true }],
  ])("explique sans jargon que les textes n'ont pas pu être chargés quand %s", async (_, options) => {
    installFakeServer(options);
    await renderApp("/regulations");

    expect(
      await screen.findByText("Les textes réglementaires n'ont pas pu être chargés. Réessayez plus tard."),
    ).toHaveAttribute("role", "alert");
    expect(screen.queryByText(/API error|Failed to fetch/)).not.toBeInTheDocument();
  });

  it("ouvre le PDF signé d'un texte dans un nouvel onglet", async () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    const user = await openRegulations();

    await user.click(
      within(card("Loi portant code foncier et domanial")).getByRole("button", { name: "Consulter" }),
    );

    expect(open).toHaveBeenCalledWith(
      "https://stockage.test/texte.pdf?token=signe",
      "_blank",
      "noopener,noreferrer",
    );
  });

  it("ouvre l'onglet pendant le clic puis y charge le lien renouvelé quand la liste a plus de 55 minutes", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const tab = { opener: window, location: { href: "" }, close: vi.fn() };
    vi.spyOn(window, "open").mockImplementation(() => tab);
    const laws = [regulation({ title: "Loi portant code foncier et domanial" })];
    const { requests } = installFakeServer({ regulations: laws });
    const user = await renderApp("/regulations");
    await screen.findByRole("heading", { name: laws[0].title });

    laws[0].url = "https://stockage.test/texte.pdf?token=nouveau";
    vi.setSystemTime(Date.now() + 56 * 60 * 1000);
    await user.click(within(card(laws[0].title)).getByRole("button", { name: "Consulter" }));

    await vi.waitFor(() =>
      expect(tab.location.href).toBe("https://stockage.test/texte.pdf?token=nouveau"),
    );
    expect(tab.opener).toBeNull();
    expect(requests.filter((r) => r.path === "/api/v1/regulations/")).toHaveLength(2);
  });

  it.each([
    [
      "le rechargement échoue",
      // Remplace le faux serveur une fois la page chargée : seul le
      // rechargement déclenché par le clic échoue.
      () => installFakeServer({ failingRequests: ["GET /api/v1/regulations/"] }),
      "Le PDF n'a pas pu être ouvert. Réessayez dans un instant.",
    ],
    [
      "le texte n'a plus de PDF",
      (laws) => {
        laws[0].url = null;
      },
      "Ce texte n'est plus disponible.",
    ],
  ])("garde la liste et l'explique quand %s au clic sur un lien expiré", async (_, change, message) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const tab = { opener: window, location: { href: "" }, close: vi.fn() };
    vi.spyOn(window, "open").mockImplementation(() => tab);
    const laws = [regulation({ title: "Loi portant code foncier et domanial" })];
    installFakeServer({ regulations: laws });
    const user = await renderApp("/regulations");
    await screen.findByRole("heading", { name: laws[0].title });

    change(laws);
    vi.setSystemTime(Date.now() + 56 * 60 * 1000);
    await user.click(within(card(laws[0].title)).getByRole("button", { name: "Consulter" }));

    expect(await screen.findByText(message)).toHaveAttribute("role", "alert");
    expect(tab.close).toHaveBeenCalled();
    expect(card(laws[0].title)).toBeInTheDocument();
  });

  it("efface le message d'échec d'un PDF quand on change d'onglet", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.spyOn(window, "open").mockImplementation(() => null);
    const laws = [regulation({ title: "Loi portant code foncier et domanial" })];
    installFakeServer({ regulations: laws });
    const user = await renderApp("/regulations");
    await screen.findByRole("heading", { name: laws[0].title });
    vi.setSystemTime(Date.now() + 56 * 60 * 1000);
    await user.click(within(card(laws[0].title)).getByRole("button", { name: "Consulter" }));
    await screen.findByText(/Autorisez les fenêtres pop-up/);

    await user.click(screen.getByRole("button", { name: "Décrets" }));

    expect(screen.queryByText(/Autorisez les fenêtres pop-up/)).not.toBeInTheDocument();
  });

  it("explique qu'il faut autoriser les pop-up quand le navigateur bloque l'onglet d'un lien renouvelé", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.spyOn(window, "open").mockImplementation(() => null);
    const laws = [regulation({ title: "Loi portant code foncier et domanial" })];
    installFakeServer({ regulations: laws });
    const user = await renderApp("/regulations");
    await screen.findByRole("heading", { name: laws[0].title });

    vi.setSystemTime(Date.now() + 56 * 60 * 1000);
    await user.click(within(card(laws[0].title)).getByRole("button", { name: "Consulter" }));

    expect(await screen.findByText(/Autorisez les fenêtres pop-up/)).toHaveAttribute("role", "alert");
  });

  it("désactive les autres PDF le temps de renouveler les liens", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const tab = { opener: window, location: { href: "" }, close: vi.fn() };
    vi.spyOn(window, "open").mockImplementation(() => tab);
    const laws = [regulation({ title: "Loi A" }), regulation({ title: "Loi B" })];
    installFakeServer({ regulations: laws, latencyMs: 200 });
    const user = await renderApp("/regulations");
    await screen.findByRole("heading", { name: "Loi A" });

    vi.setSystemTime(Date.now() + 56 * 60 * 1000);
    const consultA = within(card("Loi A")).getByRole("button", { name: "Consulter" });
    await user.click(consultA);

    expect(consultA).toHaveAttribute("aria-busy", "true");
    expect(within(card("Loi B")).getByRole("button", { name: "Consulter" })).toBeDisabled();
    await vi.waitFor(() => expect(tab.location.href).not.toBe(""));
    expect(within(card("Loi B")).getByRole("button", { name: "Consulter" })).toBeEnabled();
  });

  it("ferme l'onglet en attente quand on quitte la page pendant le renouvellement", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const tab = { opener: window, location: { href: "" }, close: vi.fn() };
    vi.spyOn(window, "open").mockImplementation(() => tab);
    const laws = [regulation({ title: "Loi portant code foncier et domanial" })];
    installFakeServer({ regulations: laws, latencyMs: 200 });
    const user = await renderApp("/regulations");
    await screen.findByRole("heading", { name: laws[0].title });

    vi.setSystemTime(Date.now() + 56 * 60 * 1000);
    await user.click(within(card(laws[0].title)).getByRole("button", { name: "Consulter" }));
    await user.click(screen.getAllByRole("link", { name: "RegChat" })[0]);

    await vi.waitFor(() => expect(tab.close).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 250));
    expect(tab.location.href).toBe("");
  });

  it("ne transmet pas l'adresse de la page au stockage des PDF", async () => {
    await openRegulations();

    expect(document.head.querySelector('meta[name="referrer"]')).toHaveAttribute("content", "no-referrer");
  });

  it("n'ouvre qu'un onglet sur un double clic pendant le rechargement", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const tab = { opener: window, location: { href: "" }, close: vi.fn() };
    const open = vi.spyOn(window, "open").mockImplementation(() => tab);
    const laws = [regulation({ title: "Loi portant code foncier et domanial" })];
    const { requests } = installFakeServer({ regulations: laws, latencyMs: 50 });
    const user = await renderApp("/regulations");
    await screen.findByRole("heading", { name: laws[0].title });

    vi.setSystemTime(Date.now() + 56 * 60 * 1000);
    await user.dblClick(within(card(laws[0].title)).getByRole("button", { name: "Consulter" }));

    await vi.waitFor(() => expect(tab.location.href).not.toBe(""));
    expect(open).toHaveBeenCalledTimes(1);
    expect(requests.filter((r) => r.path === "/api/v1/regulations/")).toHaveLength(2);
  });

  it("ouvre directement un lien encore valable, sans recharger la liste", async () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    const { requests } = installFakeServer({ regulations: REGULATIONS });
    const user = await renderApp("/regulations");
    await screen.findByRole("heading", { name: REGULATIONS[0].title });

    await user.click(within(card(REGULATIONS[0].title)).getByRole("button", { name: "Consulter" }));

    expect(open).toHaveBeenCalledWith(REGULATIONS[0].url, "_blank", "noopener,noreferrer");
    expect(requests.filter((r) => r.path === "/api/v1/regulations/")).toHaveLength(1);
  });

  it("remplace « Consulter » par un bouton désactivé quand le texte n'a pas de PDF", async () => {
    await openRegulations();

    const texte = within(card("Loi relative à la décentralisation"));
    expect(texte.getByRole("button", { name: "PDF indisponible" })).toBeDisabled();
    expect(texte.queryByRole("button", { name: "Consulter" })).not.toBeInTheDocument();
  });

  it("annonce le téléchargement de la bibliothèque complète comme à venir", async () => {
    await openRegulations();

    const button = screen.getByRole("button", { name: /Tout télécharger/ });
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription("Bientôt disponible");
  });
});
