export const resolveApiBaseUrl = (rawUrl) => {
  const value = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!value) return '/api/v1';
  if (value.endsWith('/api/v1')) return value;
  return `${value}/api/v1`;
};

export const API_BASE_URL = resolveApiBaseUrl(
  import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL
);

export const TOKEN_STORAGE_KEY = 'smartstock_auth_token';

export const NAV_ITEMS = [
  { label: 'Dashboard', to: '/dashboard', icon: 'LayoutDashboard', section: 'Main' },
  { label: 'Products', to: '/inventory', icon: 'Package', section: 'Main' },
  { label: 'Categories', to: '/categories', icon: 'Tags', section: 'Main' },
  { label: 'Stock In', to: '/stock-in', icon: 'ArrowDownToLine', section: 'Stock Control' },
  { label: 'Stock Out', to: '/stock-out', icon: 'ArrowUpFromLine', section: 'Stock Control' },
  { label: 'Suppliers', to: '/suppliers', icon: 'Truck', section: 'Operations' },
  { label: 'Inventory Reports', to: '/reports', icon: 'FileBarChart2', section: 'Operations' },
  { label: 'Notifications', to: '/notifications', icon: 'Bell', section: 'Intelligence' },
  { label: 'AI Assistant', to: '/ai-assistant', icon: 'Sparkles', section: 'Intelligence' },
  { label: 'Settings', to: '/settings', icon: 'Settings', section: 'System' },
];

export const STOCK_STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'in_stock', label: 'In Stock' },
  { value: 'low_stock', label: 'Low Stock' },
  { value: 'out_of_stock', label: 'Out of Stock' },
];

export const MOVEMENT_TYPES = [
  { value: 'IN', label: 'Stock In (Receive)' },
  { value: 'OUT', label: 'Stock Out (Dispatch)' },
  { value: 'ADJUSTMENT', label: 'Cycle Count Adjustment' },
  { value: 'TRANSFER', label: 'Location Transfer' },
];

export const USER_ROLES = [
  { value: 'operator', label: 'Operator' },
  { value: 'manager', label: 'Manager' },
  { value: 'admin', label: 'Admin' },
];

export const SUGGESTED_AI_PROMPTS = [
  'Which products are running low?',
  'How much total stock is available?',
  'Which products are out of stock?',
  'Which products should I reorder?',
  'Show me the latest stock transactions.',
  'Which category has the highest inventory?',
  'How many products are available?',
  'Give me an inventory summary.',
];
