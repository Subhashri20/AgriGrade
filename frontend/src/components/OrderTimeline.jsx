import { FiCheck, FiXCircle } from 'react-icons/fi';

const STEPS = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

const OrderTimeline = ({ status }) => {
  if (status === 'Cancelled') {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700">
        <FiXCircle className="h-5 w-5 shrink-0" />
        Order Cancelled
      </div>
    );
  }

  const currentIdx = STEPS.indexOf(status);

  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-0 sm:justify-between">
      {STEPS.map((step, idx) => {
        const completed = idx <= currentIdx;
        const active = idx === currentIdx;
        return (
          <div key={step} className="flex items-center sm:flex-1">
            <div className="flex items-center gap-2">
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition ${
                  completed
                    ? 'bg-agri-dark text-white'
                    : 'border border-slate-300 bg-white text-slate-400'
                } ${active ? 'ring-4 ring-agri-light' : ''}`}
              >
                {completed ? <FiCheck className="h-3.5 w-3.5" /> : idx + 1}
              </div>
              <span
                className={`text-xs font-semibold ${
                  completed ? 'text-agri-dark' : 'text-slate-400'
                }`}
              >
                {step}
              </span>
            </div>
            {idx < STEPS.length - 1 && (
              <div
                className={`mx-2 hidden h-0.5 flex-1 sm:block ${
                  idx < currentIdx ? 'bg-agri-dark' : 'bg-slate-200'
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};

export default OrderTimeline;
