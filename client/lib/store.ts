import { create } from 'zustand';
import { persist, createJSONStorage, StorageValue } from 'zustand/middleware';

interface User {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'CUSTOMER';
}

interface AuthState {
  user: User | null;
  token: string | null;
  setAuth: (user: User, token: string) => void;
  clearAuth: () => void;
}

// Custom sessionStorage implementation
const sessionStorageImpl = {
  getItem: (name: string): string | null => {
    try {
      return sessionStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name: string, value: string): void => {
    try {
      sessionStorage.setItem(name, value);
    } catch {
      // Ignore
    }
  },
  removeItem: (name: string): void => {
    try {
      sessionStorage.removeItem(name);
    } catch {
      // Ignore
    }
  },
};

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
          user: null,
          token: null,
          setAuth: (user, token) => set({ user, token }),
          clearAuth: () => set({ user: null, token: null }),
        }),
        {
          name: 'auth-storage',
          storage: typeof window !== 'undefined'
              ? createJSONStorage(() => sessionStorageImpl)
              : createJSONStorage(() => ({
                getItem: () => null,
                setItem: () => {},
                removeItem: () => {},
              })),
        },
    ),
);

interface CartItem {
  productId: string;
  title: string;
  price: number;
  quantity: number;
  stock: number;
}

interface CartState {
  items: CartItem[];
  addItem: (item: Omit<CartItem, 'quantity'> & { quantity?: number; stock?: number }) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  getTotal: () => number;
  updateStock: (productId: string, stock: number) => void;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  addItem: (item) => {
    const existing = get().items.find((i) => i.productId === item.productId);
    const stock = item.stock || 0;
    const quantityToAdd = item.quantity || 1;

    if (existing) {
      const newQuantity = existing.quantity + quantityToAdd;
      if (newQuantity > stock) {
        // Limit to available stock
        set({
          items: get().items.map((i) =>
              i.productId === item.productId
                  ? { ...i, quantity: stock, stock }
                  : i,
          ),
        });
      } else {
        set({
          items: get().items.map((i) =>
              i.productId === item.productId
                  ? { ...i, quantity: newQuantity, stock }
                  : i,
          ),
        });
      }
    } else {
      const finalQuantity = Math.min(quantityToAdd, stock);
      set({ items: [...get().items, { ...item, quantity: finalQuantity, stock }] });
    }
  },
  removeItem: (productId) => {
    set({ items: get().items.filter((i) => i.productId !== productId) });
  },
  updateQuantity: (productId, quantity) => {
    if (quantity <= 0) {
      get().removeItem(productId);
    } else {
      const item = get().items.find((i) => i.productId === productId);
      if (item && quantity > item.stock) {
        // Limit to available stock
        set({
          items: get().items.map((i) => (i.productId === productId ? { ...i, quantity: item.stock } : i)),
        });
      } else {
        set({
          items: get().items.map((i) => (i.productId === productId ? { ...i, quantity } : i)),
        });
      }
    }
  },
  clearCart: () => set({ items: [] }),
  getTotal: () => {
    return get().items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  },
  updateStock: (productId, stock) => {
    set({
      items: get().items.map((i) => {
        if (i.productId === productId) {
          // If current quantity exceeds new stock, limit it
          return { ...i, stock, quantity: Math.min(i.quantity, stock) };
        }
        return i;
      }),
    });
  },
}));