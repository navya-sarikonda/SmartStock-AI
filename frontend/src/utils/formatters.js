export const formatCurrency = (value = 0) => {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
};

export const formatNumber = (value = 0) => {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-US').format(num);
};

export const formatDateTime = (dateValue) => {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getStockStatusMeta = (status) => {
  switch (status) {
    case 'in_stock':
      return { label: 'In Stock', variant: 'success' };
    case 'low_stock':
      return { label: 'Low Stock', variant: 'warning' };
    case 'out_of_stock':
      return { label: 'Out of Stock', variant: 'danger' };
    default:
      return { label: status || 'Unknown', variant: 'neutral' };
  }
};

export const getMovementTypeMeta = (type) => {
  switch (type) {
    case 'IN':
      return { label: 'Stock In', variant: 'success' };
    case 'OUT':
      return { label: 'Stock Out', variant: 'danger' };
    case 'ADJUSTMENT':
      return { label: 'Adjustment', variant: 'warning' };
    case 'TRANSFER':
      return { label: 'Transfer', variant: 'info' };
    default:
      return { label: type || 'N/A', variant: 'neutral' };
  }
};

export const formatLocation = (location) => {
  if (!location) return '—';
  return `${location.zone || 'A'}-${location.aisle || '01'}-${location.bin || '01'}`;
};

export const getInitials = (name = '') => {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'SS';
};

