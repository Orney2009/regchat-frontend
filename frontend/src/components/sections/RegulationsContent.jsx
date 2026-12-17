import { useEffect, useId, useRef, useState } from "react";
import { getRegulations } from "../../utils/regulationsService";
import Pagination from "../ui/Pagination";

// Insensible à la casse et aux accents : « decret » doit trouver « Décret ».
const normalize = (text) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const MAIN_DOC_TYPES = ["loi", "decret", "arrete"];

// « Autres » prend tout type hors des trois principaux (circulaire, norme,
// guide, autre…, ou type absent), pour qu'aucun texte renvoyé ne soit invisible.
const TABS = [
  { key: "loi", label: "Lois", matches: (docType) => docType === "loi" },
  { key: "decret", label: "Décrets", matches: (docType) => docType === "decret" },
  { key: "arrete", label: "Arrêtés", matches: (docType) => docType === "arrete" },
  { key: "autres", label: "Autres", matches: (docType) => !MAIN_DOC_TYPES.includes(docType) },
];

// enacted_date est une date sans heure : la formater en UTC évite qu'un
// fuseau à l'ouest de Greenwich n'affiche la veille.
const enactedDateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });

// Le backend signe les URL des PDF pour une heure ; au-delà de 55 min on
// recharge la liste avant d'ouvrir, plutôt que d'ouvrir un lien expiré.
const SIGNED_URL_MAX_AGE_MS = 55 * 60 * 1000;

const loadItems = async () => {
  const data = await getRegulations();
  return (data || []).map((r) => ({
    id: r.id || r.title,
    domain: r.domain || "",
    title: r.title || "",
    authority: r.description || "",
    doc_type: r.doc_type || "",
    enactedDate: r.enacted_date && !Number.isNaN(Date.parse(r.enacted_date)) ? r.enacted_date : null,
    url: r.url || null,
  }));
};

// Via une fonction du module : react-hooks/purity prend à tort ce gestionnaire
// de clic asynchrone pour du code exécuté au rendu.
const now = () => Date.now();

const isStale = (loadedAt) => now() - loadedAt >= SIGNED_URL_MAX_AGE_MS;

const openPdf = (url) => window.open(url, "_blank", "noopener,noreferrer");

const matchesQuery = (item, query) => {
  const needle = normalize(query.trim());
  if (!needle) return true;
  return [item.title, item.domain, item.authority].some((field) => normalize(field).includes(needle));
};

const RegulationsContent = () => {
  const cardIdPrefix = useId();
  const [items, setItems] = useState([]);
  const loadedAtRef = useRef(0);
  const isRefreshingRef = useRef(false);
  const pendingTabRef = useRef(null);
  const [activeFilter, setActiveFilter] = useState("loi");
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [consultError, setConsultError] = useState("");
  const [refreshingId, setRefreshingId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    let mounted = true;
    async function load() {
      setIsLoading(true);
      setHasError(false);
      try {
        const loaded = await loadItems();
        if (!mounted) return;
        setItems(loaded);
        loadedAtRef.current = now();
      } catch {
        if (!mounted) return;
        setHasError(true);
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, []);

  // Quitter la page pendant un renouvellement laisserait sinon un onglet vide.
  useEffect(
    () => () => {
      pendingTabRef.current?.close();
      pendingTabRef.current = null;
    },
    [],
  );

  const activeTab = TABS.find((tab) => tab.key === activeFilter);
  const filteredItems = items.filter((i) => activeTab.matches(i.doc_type) && matchesQuery(i, query));

  const trimmedQuery = query.trim();
  const resultsSummary =
    filteredItems.length > 0
      ? `${filteredItems.length} texte${filteredItems.length > 1 ? "s" : ""}`
      : trimmedQuery
        ? `Aucun texte ne correspond à « ${trimmedQuery} ».`
        : "Aucun texte dans cette catégorie.";

  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedItems = filteredItems.slice(startIndex, startIndex + itemsPerPage);

  const handleFilter = (filter) => {
    setActiveFilter(filter);
    handlePageChange(1);
  };

  // Un message d'échec vise une carte précise : il ne doit pas survivre à son
  // départ de l'écran.
  const handlePageChange = (page) => {
    setCurrentPage(page);
    setConsultError("");
  };

  const handleConsult = async (card) => {
    setConsultError("");
    if (!isStale(loadedAtRef.current)) {
      openPdf(card.url);
      return;
    }
    // Safari bloque un window.open lancé après un await : l'onglet est ouvert
    // pendant le clic, puis reçoit l'URL renouvelée. L'opener est coupé avant
    // de quitter about:blank, ce qui garde la protection de noopener.
    if (isRefreshingRef.current) return;
    isRefreshingRef.current = true;
    setRefreshingId(card.id);
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;
    pendingTabRef.current = tab;
    try {
      const fresh = await loadItems();
      if (tab && pendingTabRef.current !== tab) return;
      setItems(fresh);
      loadedAtRef.current = now();
      const freshUrl = fresh.find((item) => item.id === card.id)?.url;
      if (!freshUrl) {
        tab?.close();
        setConsultError("Ce texte n'est plus disponible.");
      } else if (tab) {
        tab.location.href = freshUrl;
      } else {
        setConsultError(
          "Votre navigateur a bloqué l'ouverture du PDF. Autorisez les fenêtres pop-up pour RegChat, puis réessayez.",
        );
      }
    } catch {
      tab?.close();
      setConsultError("Le PDF n'a pas pu être ouvert. Réessayez dans un instant.");
    } finally {
      if (pendingTabRef.current === tab) pendingTabRef.current = null;
      isRefreshingRef.current = false;
      setRefreshingId(null);
    }
  };

  const handleQuery = (event) => {
    setQuery(event.target.value);
    handlePageChange(1);
  };

  return (
    <div className="max-w-[1200px] mx-auto w-full px-lg py-xl">
      {/* Un lien renouvelé est chargé depuis cette page, pas par window.open avec
          noreferrer : sans cette politique, l'adresse de la page partirait vers le stockage. */}
      <meta name="referrer" content="no-referrer" />
      <div className="mb-lg">
        <h2 className="font-h1 text-h1 text-primary mb-xs flex flex-start">Répertoire Réglementaire</h2>
        <div className="h-1 w-24 bg-secondary rounded-full"></div>
        <p className="font-body-lg text-body-lg text-on-surface-variant mt-md max-w-2xl text-left">
          Accédez à l'ensemble des textes juridiques régissant l'urbanisme, l'aménagement du territoire et la construction en République du Bénin.
        </p>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant p-lg mb-xl flex flex-col justify-center relative overflow-hidden">
        <div className="beninese-pattern absolute inset-0 pointer-events-none"></div>
        <label
          htmlFor="regulations-search"
          className="font-label-bold text-caption uppercase text-secondary mb-sm block"
        >
          Recherche juridique
        </label>
        <div className="relative group">
          <span
            className="material-symbols-outlined absolute left-md top-1/2 -translate-y-1/2 text-outline group-focus-within:text-primary-container"
            aria-hidden="true"
          >
            search
          </span>
          <input
            id="regulations-search"
            className="w-full bg-white border border-outline-variant pl-xl pr-md py-md font-body-md focus:ring-2 focus:ring-primary-container/20 focus:border-primary-container outline-none transition-all"
            placeholder="Rechercher par titre, domaine ou autorité..."
            type="search"
            value={query}
            onChange={handleQuery}
          />
        </div>
      </div>

      <div className="flex border-b border-outline-variant mb-lg space-x-xl overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            aria-pressed={activeFilter === tab.key}
            onClick={() => handleFilter(tab.key)}
            className={`pb-md border-b-2 uppercase tracking-widest whitespace-nowrap font-label-bold text-sm ${
              activeFilter === tab.key
                ? "border-primary text-primary"
                : "border-transparent text-outline hover:text-primary transition-colors"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {!isLoading && !hasError && (
        <p role="status" className="text-caption text-on-surface-variant mb-md">
          {resultsSummary}
        </p>
      )}

      {consultError && (
        <p role="alert" className="text-negative mb-md">
          {consultError}
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-lg">
        {isLoading ? (
          <div className="col-span-full text-center py-md">Chargement...</div>
        ) : hasError ? (
          <p role="alert" className="col-span-full text-center text-negative py-md">
            Les textes réglementaires n'ont pas pu être chargés. Réessayez plus tard.
          </p>
        ) : (
          <>
            {paginatedItems.map((card, index) => (
              <article
                key={card.id}
                aria-labelledby={`${cardIdPrefix}-${index}`}
                className="bg-surface-container-lowest border border-outline-variant hover:border-primary-container transition-all hover:shadow-lg group flex flex-col"
              >
                <div className="h-1 bg-secondary w-1/4 group-hover:w-full transition-all duration-300"></div>
                <div className="p-lg flex-1">
                  <div className="flex justify-between items-start mb-md">
                    <span className="text-[10px] font-label-bold text-secondary uppercase tracking-tighter">{card.domain}</span>
                    <span className="material-symbols-outlined text-outline text-md" aria-hidden="true">
                      description
                    </span>
                  </div>
                  <h4 id={`${cardIdPrefix}-${index}`} className="font-h3 text-body-lg text-primary mb-sm">
                    {card.title}
                  </h4>
                  <p className="text-on-surface-variant font-body-md text-sm mb-xs line-clamp-3">{card.authority}</p>
                  {card.enactedDate && (
                    <p className="text-caption text-outline mb-lg">
                      Adopté le{" "}
                      <time dateTime={card.enactedDate}>
                        {enactedDateFormat.format(new Date(card.enactedDate))}
                      </time>
                    </p>
                  )}
                </div>
                <div className="p-lg pt-0">
                  <button
                    type="button"
                    disabled={!card.url || refreshingId !== null}
                    aria-busy={refreshingId === card.id}
                    onClick={() => handleConsult(card)}
                    className="w-full bg-primary text-white py-sm font-label-bold text-xs uppercase tracking-widest hover:bg-primary-container transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-primary"
                  >
                    {card.url ? "Consulter" : "PDF indisponible"}
                  </button>
                </div>
              </article>
            ))}

            <div className="bg-secondary-container/10 border-2 border-dashed border-secondary/30 p-lg flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mb-md shadow-sm">
                <span className="material-symbols-outlined text-secondary" aria-hidden="true">
                  cloud_download
                </span>
              </div>
              <h4 className="font-h3 text-body-md text-on-secondary-container mb-xs">Bibliothèque Complète</h4>
              <p className="text-caption text-on-secondary-container mb-lg">
                Téléchargez l'intégralité des textes du répertoire.
              </p>
              <button
                type="button"
                disabled
                aria-describedby="library-download-status"
                className="text-secondary font-label-bold text-xs uppercase tracking-widest flex items-center gap-2 opacity-60 cursor-not-allowed"
              >
                Tout télécharger (PDF)
              </button>
              <p id="library-download-status" className="mt-xs text-caption text-on-secondary-container">
                Bientôt disponible
              </p>
            </div>
          </>
        )}
      </div>

      {/* Pagination Controls */}
      {!isLoading && !hasError && filteredItems.length > 0 && (
        <Pagination 
          currentPage={currentPage} 
          totalPages={totalPages} 
          onPageChange={handlePageChange} 
        />
      )}

      <div className="my-xl flex items-center">
        <div className="flex-1 h-px bg-outline-variant"></div>
        <div className="px-md flex items-center gap-md">
          <span className="material-symbols-outlined text-secondary text-lg" aria-hidden="true">
            filter_vintage
          </span>
        </div>
        <div className="flex-1 h-px bg-outline-variant"></div>
      </div>

      <div className="opacity-80 mb-xl">
        <div className="flex gap-md">
          <span className="material-symbols-outlined text-primary" aria-hidden="true">
            menu_book
          </span>
          <div>
            <h5 className="font-label-bold text-sm text-primary uppercase mb-xs">Sources</h5>
            <p className="text-caption leading-relaxed">
              Textes issus du Journal officiel de la République du Bénin. Vérifiez toujours la version en vigueur.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegulationsContent;
