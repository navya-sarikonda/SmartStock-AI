import { createContext, useCallback, useContext, useState } from 'react';
import { categoryService } from '../services/categoryService';
import { supplierService } from '../services/supplierService';

const InventoryContext = createContext(null);

export const InventoryProvider = ({ children }) => {
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  const refreshMetadata = useCallback(async () => {
    try {
      const [catRes, supRes] = await Promise.all([
        categoryService.list(),
        supplierService.list(),
      ]);
      setCategories(catRes.data || []);
      setSuppliers(supRes.data || []);
    } catch {
      // Handled per-page with visible error feedback
    }
  }, []);

  return (
    <InventoryContext.Provider
      value={{
        categories,
        suppliers,
        setCategories,
        setSuppliers,
        refreshMetadata,
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
};

export const useInventory = () => {
  const ctx = useContext(InventoryContext);
  if (!ctx) throw new Error('useInventory must be used within InventoryProvider');
  return ctx;
};

