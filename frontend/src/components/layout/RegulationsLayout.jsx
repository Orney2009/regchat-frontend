import MobileNav from "./MobileNav";
import SideNavBar from "./SideNavBar";

const RegulationsLayout = ({ children }) => {
  return (
    <div className="flex flex-col md:flex-row h-screen overflow-hidden bg-surface text-on-surface font-body-md">
      <MobileNav activeLabel="Textes règlementaires" />
      <SideNavBar activeLabel="Textes règlementaires" />
      <main className="flex-1 flex flex-col min-h-0 overflow-y-auto relative">
        {children}
      </main>
    </div>
  );
};

export default RegulationsLayout;
