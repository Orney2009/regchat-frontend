import { useEffect, useState } from "react";
import { getRegulations } from "../../utils/regulationsService";
import Pagination from "../ui/Pagination";

// Insensible à la casse et aux accents : « decret » doit trouver « Décret ».
const normalize = (text) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const matchesQuery = (item, query) => {
  const needle = normalize(query.trim());
  if (!needle) return true;
  return [item.title, item.category, item.description].some((field) => normalize(field).includes(needle));
};

const RegulationsContent = () => {
  const [items, setItems] = useState([]);
  const [activeFilter, setActiveFilter] = useState("loi");
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    let mounted = true;
    async function load() {
      setIsLoading(true);
      setHasError(false);
      try {
        const data = await getRegulations();
        const mapped = (data || []).map((r) => ({
          id: r.id || r.title,
          category: r.domain || "",
          title: r.title || "",
          description: r.description || "",
          doc_type: r.doc_type || "",
          icon: r.icon || "description",
          url: r.url || null,
        }));
        if (!mounted) return;
        setItems(mapped);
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

  const filteredItems = items.filter((i) => i.doc_type === activeFilter && matchesQuery(i, query));

  const handleFilter = (filter) => {
    setActiveFilter(filter);
    setCurrentPage(1);
  };

  const handleQuery = (event) => {
    setQuery(event.target.value);
    setCurrentPage(1);
  };

  return (
    <div className="max-w-[1200px] mx-auto w-full px-lg py-xl">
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
        <button
          onClick={() => handleFilter("loi")}
          className={`pb-md border-b-2 uppercase tracking-widest whitespace-nowrap font-label-bold text-sm ${
            activeFilter === "loi"
              ? "border-primary text-primary"
              : "border-transparent text-outline hover:text-primary transition-colors"
          }`}
        >
          Lois
        </button>
        <button
          onClick={() => handleFilter("decret")}
          className={`pb-md border-b-2 uppercase tracking-widest whitespace-nowrap font-label-bold text-sm ${
            activeFilter === "decret"
              ? "border-primary text-primary"
              : "border-transparent text-outline hover:text-primary transition-colors"
          }`}
        >
          Décrets
        </button>
        <button
          onClick={() => handleFilter("arrete")}
          className={`pb-md border-b-2 uppercase tracking-widest whitespace-nowrap font-label-bold text-sm ${
            activeFilter === "arrete"
              ? "border-primary text-primary"
              : "border-transparent text-outline hover:text-primary transition-colors"
          }`}
        >
          Arrêtés
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-lg">
        {isLoading ? (
          <div className="col-span-full text-center py-md">Chargement...</div>
        ) : hasError ? (
          <p role="alert" className="col-span-full text-center text-negative py-md">
            Les textes réglementaires n'ont pas pu être chargés. Réessayez plus tard.
          </p>
        ) : (() => {
          const startIndex = (currentPage - 1) * itemsPerPage;
          const paginatedItems = filteredItems.slice(startIndex, startIndex + itemsPerPage);

          return (
            <>
              {paginatedItems.length === 0 && (
                <p className="col-span-full text-center text-on-surface-variant py-md">
                  {query.trim()
                    ? `Aucun texte ne correspond à « ${query.trim()} ».`
                    : "Aucun texte dans cette catégorie."}
                </p>
              )}

              {paginatedItems.map((card) => (
                <article
                  key={card.id}
                  className="bg-surface-container-lowest border border-outline-variant hover:border-primary-container transition-all hover:shadow-lg group flex flex-col"
                >
                  <div className="h-1 bg-secondary w-1/4 group-hover:w-full transition-all duration-300"></div>
                  <div className="p-lg flex-1">
                    <div className="flex justify-between items-start mb-md">
                      <span className="text-[10px] font-label-bold text-secondary uppercase tracking-tighter">{card.category}</span>
                      <span className="material-symbols-outlined text-outline text-md" aria-hidden="true">
                        {card.icon}
                      </span>
                    </div>
                    <h4 className="font-h3 text-body-lg text-primary mb-sm">{card.title}</h4>
                    <p className="text-on-surface-variant font-body-md text-sm mb-lg line-clamp-3">{card.description}</p>
                  </div>
                  <div className="p-lg pt-0">
                    <button
                      type="button"
                      disabled={!card.url}
                      aria-label={card.url ? undefined : "Consulter (PDF indisponible)"}
                      title={card.url ? undefined : "Le PDF de ce texte n'est pas disponible."}
                      onClick={() => window.open(card.url, "_blank", "noopener,noreferrer")}
                      className="w-full bg-primary text-white py-sm font-label-bold text-xs uppercase tracking-widest hover:bg-primary-container transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-primary"
                    >
                      Consulter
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
                  Téléchargez l'intégralité du répertoire juridique en format compressé.
                </p>
                <button
                  type="button"
                  disabled
                  className="text-secondary font-label-bold text-xs uppercase tracking-widest flex items-center gap-2 opacity-60 cursor-not-allowed"
                >
                  Tout télécharger (PDF)
                </button>
                <p className="mt-xs text-caption text-on-secondary-container">Bientôt disponible</p>
              </div>
            </>
          );
        })()}
      </div>

      {/* Pagination Controls */}
      {!isLoading && !hasError && filteredItems.length > 0 && (
        <Pagination 
          currentPage={currentPage} 
          totalPages={Math.ceil(filteredItems.length / itemsPerPage)} 
          onPageChange={setCurrentPage} 
        />
      )}

      <div className="my-xl flex items-center">
        <div className="flex-1 h-px bg-outline-variant"></div>
        <div className="px-md flex items-center gap-md">
          <span className="material-symbols-outlined text-secondary text-lg" data-icon="filter_vintage">
            filter_vintage
          </span>
        </div>
        <div className="flex-1 h-px bg-outline-variant"></div>
      </div>

      <div className="opacity-80 mb-xl">
        <div className="flex gap-md">
          <span className="material-symbols-outlined text-primary" data-icon="menu_book">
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
