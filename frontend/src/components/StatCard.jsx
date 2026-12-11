const StatCard = ({ title, value, subtitle, icon: Icon, accent = 'green' }) => {
  const accentMap = {
    green: 'bg-emerald-50 text-agri-dark border-emerald-100',
    gold: 'bg-amber-50 text-amber-700 border-amber-100',
    blue: 'bg-blue-50 text-blue-700 border-blue-100',
    red: 'bg-red-50 text-red-700 border-red-100',
    purple: 'bg-purple-50 text-purple-700 border-purple-100',
  };

  return (
    <div className="card flex items-start justify-between gap-4 transition hover:shadow-soft">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
        <p className="mt-2 font-display text-2xl font-bold text-slate-900 truncate">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
      </div>
      {Icon && (
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
            accentMap[accent] || accentMap.green
          }`}
        >
          <Icon className="h-5 w-5" />
        </div>
      )}
    </div>
  );
};

export default StatCard;
