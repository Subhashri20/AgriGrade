import { FaSeedling } from 'react-icons/fa';

const BrandLogo = ({ light = false, size = 'md' }) => {
  const iconBox = size === 'sm' ? 'h-8 w-8' : 'h-10 w-10';
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`flex ${iconBox} items-center justify-center rounded-xl shadow-sm ${
          light ? 'bg-agri-gold text-agri-dark' : 'bg-agri-dark text-agri-gold'
        }`}
      >
        <FaSeedling className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} />
      </div>
      <div className="leading-tight">
        <span
          className={`font-display ${textSize} font-extrabold tracking-tight ${
            light ? 'text-white' : 'text-agri-dark'
          }`}
        >
          Agri<span className="text-agri-fresh">Grade</span>
        </span>
        <p
          className={`text-[10px] font-medium uppercase tracking-wider ${
            light ? 'text-emerald-200' : 'text-slate-500'
          }`}
        >
          Smart Quality & Pricing
        </p>
      </div>
    </div>
  );
};

export default BrandLogo;
