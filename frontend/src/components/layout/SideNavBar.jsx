import Button from "../ui/Button";
import logo from "../../assets/logo.png";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useChat } from "../../context/ChatContext";
import { useLogout } from "../../hooks/useLogout";

const NavItem = ({ icon, label, active = false, onClick = () => {} }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        flex w-full items-center gap-3 px-4 py-3 rounded-sm text-left uppercase
        transition-all duration-200 cursor-pointer
        ${
          active
            ? "bg-stone-200/50 dark:bg-stone-800 text-primary dark:text-emerald-400 border-r-4 border-primary hover:bg-stone-100 dark:hover:bg-stone-800/50"
            : "text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800/50"
        }
      `}
    >
      <span className="material-symbols-outlined" data-icon={icon}>
        {icon}
      </span>
      <span>{label}</span>
    </button>
  );
};

export const SIDE_NAV_CLASSES =
  "bg-stone-50 dark:bg-stone-900 text-primary dark:text-emerald-400 font-sans text-xs uppercase font-semibold tracking-widest flex-col py-6";

/**
 * Contenu de la navigation, partagé entre la barre latérale du bureau et le
 * panneau mobile. `onNavigate` est appelé après chaque action qui change de vue.
 */
export const SideNavContent = ({ activeLabel = null, onNavigate = () => {} }) => {
  const navigate = useNavigate();
  const { resetConversation } = useChat();
  const { isAuthenticated, user } = useAuth();
  const logout = useLogout();

  const handleNewConsultation = () => {
    resetConversation();
    navigate("/chat");
    onNavigate();
  };

  const navItems = [
    { icon: "history", label: "Historique", active: activeLabel === "Historique" },
    { icon: "folder_open", label: "Documents", active: activeLabel === "Documents" },
    { icon: "map", label: "Carte", active: activeLabel === "Carte" },
    { icon: "gavel", label: "Textes règlementaires", active: activeLabel === "Textes règlementaires", path: "/regulations" },
  ];

  const helpItems = [
    { icon: "person", label: "Mon compte" },
    { icon: "help", label: "Centre d'aide" },
  ];

  return (
    <>
      <Link className="block px-6 mb-10" onClick={onNavigate} to="/">
        <div className="flex items-center gap-3 mb-2">
          <img
            alt="Government Seal"
            className="w-8 h-8 rounded-sm object-cover"
            src={logo}
          />
          <h1 className="text-lg font-black text-primary dark:text-emerald-400">
            RegChat
          </h1>
        </div>
      </Link>

      {/* Navigation Items */}
      <nav className="flex-1 px-4 space-y-1">
        {navItems.map((item, idx) => (
          <NavItem
            key={idx}
            {...item}
            onClick={() => {
              if (item.path) {
                resetConversation();
                navigate(item.path);
                onNavigate();
              }
            }}
          />
        ))}
      </nav>

      {/* Footer */}
      <div className="px-4 mt-auto space-y-6">
        <Button
          variant="primary"
          icon="add"
          className="w-full"
          onClick={handleNewConsultation}
        >
          New Consultation
        </Button>

        <div className="pt-6 border-t border-stone-200 dark:border-stone-800 space-y-1">
          {helpItems.map((item, idx) => (
            <div
              key={idx}
              className="flex items-center gap-3 text-stone-600 dark:text-stone-400 px-4 py-3 hover:bg-stone-100 dark:hover:bg-stone-800/50 transition-all cursor-pointer rounded-sm"
            >
              <span className="material-symbols-outlined" data-icon={item.icon}>
                {item.icon}
              </span>
              <span>{item.label}</span>
            </div>
          ))}
        </div>

        <div className="pt-6 border-t border-stone-200 dark:border-stone-800 px-4 space-y-3 normal-case tracking-normal">
          {isAuthenticated ? (
            <>
              <p className="text-stone-600 dark:text-stone-400 truncate" title={user.email}>
                {user.email}
              </p>
              <button
                className="flex items-center gap-2 text-primary hover:underline"
                onClick={logout}
                type="button"
              >
                <span aria-hidden="true" className="material-symbols-outlined" data-icon="logout">
                  logout
                </span>
                Se déconnecter
              </button>
            </>
          ) : (
            <Link className="flex items-center gap-2 text-primary hover:underline" to="/login">
              <span aria-hidden="true" className="material-symbols-outlined" data-icon="login">
                login
              </span>
              Se connecter
            </Link>
          )}
        </div>
      </div>
    </>
  );
};

const SideNavBar = ({ activeLabel = null }) => (
  <aside className={`${SIDE_NAV_CLASSES} hidden md:flex h-screen w-70 border-r border-stone-200 dark:border-stone-800`}>
    <SideNavContent activeLabel={activeLabel} />
  </aside>
);

export default SideNavBar;
