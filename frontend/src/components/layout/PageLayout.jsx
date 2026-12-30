import MobileNav from "./MobileNav";
import SideNavBar from "./SideNavBar";

const PageLayout = ({ children }) => {
  return (
    <div className="w-full bg-background text-on-background font-body-md h-screen flex flex-col md:flex-row light dark:bg-stone-900 dark:text-stone-100">
      <MobileNav />
      <SideNavBar />

      <main className="flex-1 flex flex-col min-h-0 overflow-hidden w-full">
        {children}
      </main>
    </div>
  );
};

export default PageLayout;
