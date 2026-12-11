export const formatCurrency = (amount) => {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(num);
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const resolveImageUrl = (url) => {
  if (!url) {
    return 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80';
  }
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  const apiUrl = import.meta.env.VITE_API_URL || '';
  if (apiUrl.startsWith('http')) {
    const origin = apiUrl.replace(/\/api\/?$/, '');
    return `${origin}${url}`;
  }
  return url;
};

export const getGradeBadgeClass = (grade) => {
  if (grade === 'A') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  if (grade === 'B') return 'bg-amber-100 text-amber-800 border-amber-200';
  if (grade === 'C') return 'bg-orange-100 text-orange-800 border-orange-200';
  return 'bg-slate-100 text-slate-700 border-slate-200';
};

export const getStatusBadgeClass = (status) => {
  const s = String(status || '').toLowerCase();
  if (['approved', 'delivered', 'paid', 'available', 'active'].includes(s)) {
    return 'bg-emerald-100 text-emerald-800';
  }
  if (['pending', 'processing'].includes(s)) {
    return 'bg-amber-100 text-amber-800';
  }
  if (['confirmed', 'shipped'].includes(s)) {
    return 'bg-blue-100 text-blue-800';
  }
  if (['rejected', 'cancelled', 'failed', 'out_of_stock', 'inactive'].includes(s)) {
    return 'bg-red-100 text-red-800';
  }
  if (s === 'refunded') {
    return 'bg-purple-100 text-purple-800';
  }
  return 'bg-slate-100 text-slate-700';
};

export const exportToCSV = (filename, headers, rows) => {
  const escapeCell = (val) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };
  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
