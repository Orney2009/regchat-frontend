import { LEGAL_NOTICE } from "../../../config/legalNotice";

const HomeFooter = () => {
  return (
    <footer className="bg-slate-50 border-t border-slate-200 w-full mt-auto">
      <div className="flex flex-col md:flex-row justify-between items-center max-w-7xl mx-auto py-12 px-8 gap-6">
        <p className="font-caption text-xs uppercase tracking-widest text-slate-500">
          {LEGAL_NOTICE}
        </p>
      </div>
    </footer>
  );
};

export default HomeFooter;
