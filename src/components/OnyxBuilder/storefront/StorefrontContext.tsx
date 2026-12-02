import React, { createContext, useContext, useEffect, useState } from 'react';
import type { HeaderDemoCartItem } from '../header/headerTypes';

export interface StorefrontProductInput {
  id: string;
  name: string;
  price: number;
  imageUrl?: string;
  variantLabel?: string;
  quantity?: number;
}

export interface StorefrontCartItem {
  id: string;
  productId?: string;
  name: string;
  variantLabel?: string;
  price: number;
  quantity: number;
  imageUrl: string;
}

export function buildCartLineKey(productId: string, variantLabel?: string): string {
  const cleanVar = variantLabel?.trim();
  return cleanVar ? `${productId}::${cleanVar}` : productId;
}

export interface StorefrontWishlistItem {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
}

export interface StorefrontUser {
  name: string;
  email: string;
}

export interface StorefrontOrder {
  id: string;
  createdAt: string;
  total: number;
  itemCount: number;
  status: string;
}

export type StorefrontAuthModalMode = 'login' | 'register' | 'orders' | null;

export interface StorefrontContextValue {
  cartItems: StorefrontCartItem[];
  cartSubtotal: number;
  cartTotalCount: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (item: StorefrontProductInput, openDrawer?: boolean) => void;
  updateCartQuantity: (id: string, delta: number) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  wishlistItems: StorefrontWishlistItem[];
  isWishlistOpen: boolean;
  setIsWishlistOpen: (open: boolean) => void;
  toggleWishlist: (item: StorefrontProductInput) => void;
  removeFromWishlist: (id: string) => void;
  moveWishlistToCart: (id: string) => void;
  user: StorefrontUser | null;
  orders: StorefrontOrder[];
  authModalMode: StorefrontAuthModalMode;
  setAuthModalMode: (mode: StorefrontAuthModalMode) => void;
  loginUser: (email: string, name?: string) => void;
  registerUser: (name: string, email: string) => void;
  logoutUser: () => void;
  recordOrder: (total: number, itemCount: number) => StorefrontOrder;
  storefrontNotice: string | null;
}

const StorefrontContext = createContext<StorefrontContextValue | null>(null);

interface StorefrontProviderProps {
  initialCartItems: HeaderDemoCartItem[];
  children: React.ReactNode;
}

const DEFAULT_WISHLIST_SEED: StorefrontWishlistItem[] = [
  {
    id: 'p3',
    name: 'Leather Sneakers',
    price: 149,
    imageUrl:
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
  },
];

export const StorefrontProvider = ({
  initialCartItems,
  children,
}: StorefrontProviderProps) => {
  const [cartItems, setCartItems] = useState<StorefrontCartItem[]>(() =>
    initialCartItems.map((item) => ({
      id: item.id,
      name: item.name,
      price: item.price,
      quantity: Math.max(1, item.quantity),
      imageUrl: item.imageUrl,
    }))
  );
  const [wishlistItems, setWishlistItems] = useState<StorefrontWishlistItem[]>(
    DEFAULT_WISHLIST_SEED
  );
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [user, setUser] = useState<StorefrontUser | null>(null);
  const [orders, setOrders] = useState<StorefrontOrder[]>([]);
  const [authModalMode, setAuthModalMode] =
    useState<StorefrontAuthModalMode>(null);
  const [storefrontNotice, setStorefrontNotice] = useState<string | null>(null);

  const [userEditedCart, setUserEditedCart] = useState(false);

  const showNotice = (msg: string) => {
    setStorefrontNotice(msg);
  };

  useEffect(() => {
    if (!storefrontNotice) return;
    const t = window.setTimeout(() => setStorefrontNotice(null), 2400);
    return () => window.clearTimeout(t);
  }, [storefrontNotice]);

  // Keep demo seed items in sync until the visitor interacts with the cart
  const demoSignature = JSON.stringify(initialCartItems);
  useEffect(() => {
    if (userEditedCart) return;
    setCartItems(
      initialCartItems.map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: Math.max(1, item.quantity),
        imageUrl: item.imageUrl,
      }))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoSignature, userEditedCart]);

  const addToCart = (item: StorefrontProductInput, openDrawer = false) => {
    setUserEditedCart(true);
    const cleanVariant = item.variantLabel?.trim() || undefined;
    const lineKey = buildCartLineKey(item.id, cleanVariant);
    const qtyToAdd = Math.max(1, Math.floor(item.quantity ?? 1));

    setCartItems((prev) => {
      const existing = prev.find((p) => p.id === lineKey);
      if (existing) {
        return prev.map((p) =>
          p.id === lineKey ? { ...p, quantity: p.quantity + qtyToAdd } : p
        );
      }
      return [
        ...prev,
        {
          id: lineKey,
          productId: item.id,
          name: item.name,
          variantLabel: cleanVariant,
          price: item.price,
          quantity: qtyToAdd,
          imageUrl: item.imageUrl || '',
        },
      ];
    });
    showNotice(
      cleanVariant
        ? `"${item.name} (${cleanVariant})" adicionado ao carrinho`
        : `"${item.name}" adicionado ao carrinho`
    );
    if (openDrawer) setIsCartOpen(true);
  };

  const updateCartQuantity = (id: string, delta: number) => {
    setUserEditedCart(true);
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (id: string) => {
    setUserEditedCart(true);
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  };

  const clearCart = () => {
    setUserEditedCart(true);
    setCartItems([]);
  };

  const toggleWishlist = (item: StorefrontProductInput) => {
    setWishlistItems((prev) => {
      const exists = prev.some((w) => w.id === item.id);
      if (exists) {
        return prev.filter((w) => w.id !== item.id);
      }
      return [
        ...prev,
        {
          id: item.id,
          name: item.name,
          price: item.price,
          imageUrl: item.imageUrl || '',
        },
      ];
    });
  };

  const removeFromWishlist = (id: string) => {
    setWishlistItems((prev) => prev.filter((w) => w.id !== id));
  };

  const moveWishlistToCart = (id: string) => {
    const target = wishlistItems.find((w) => w.id === id);
    if (!target) return;
    addToCart(target, true);
    removeFromWishlist(id);
    setIsWishlistOpen(false);
  };

  const loginUser = (email: string, name?: string) => {
    const inferredName =
      name?.trim() ||
      email
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase()) ||
      'Cliente';
    setUser({ name: inferredName, email: email.trim() });
    setAuthModalMode(null);
    showNotice(`Bem-vindo, ${inferredName}!`);
  };

  const registerUser = (name: string, email: string) => {
    const cleanName = name.trim() || 'Cliente';
    setUser({ name: cleanName, email: email.trim() });
    setAuthModalMode(null);
    showNotice(`Conta criada com sucesso, ${cleanName}!`);
  };

  const logoutUser = () => {
    setUser(null);
    setAuthModalMode(null);
    showNotice('Você saiu da sua conta.');
  };

  const recordOrder = (total: number, itemCount: number): StorefrontOrder => {
    const order: StorefrontOrder = {
      id: `ONX-${Math.floor(100000 + Math.random() * 900000)}`,
      createdAt: new Date().toLocaleString('pt-BR'),
      total,
      itemCount,
      status: 'Confirmado',
    };
    setOrders((prev) => [order, ...prev]);
    clearCart();
    return order;
  };

  const cartSubtotal = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const cartTotalCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <StorefrontContext.Provider
      value={{
        cartItems,
        cartSubtotal,
        cartTotalCount,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        wishlistItems,
        isWishlistOpen,
        setIsWishlistOpen,
        toggleWishlist,
        removeFromWishlist,
        moveWishlistToCart,
        user,
        orders,
        authModalMode,
        setAuthModalMode,
        loginUser,
        registerUser,
        logoutUser,
        recordOrder,
        storefrontNotice,
      }}
    >
      {children}
    </StorefrontContext.Provider>
  );
};

export function useStorefront(): StorefrontContextValue {
  const ctx = useContext(StorefrontContext);
  if (!ctx) {
    throw new Error('useStorefront must be used inside StorefrontProvider');
  }
  return ctx;
}

export function useOptionalStorefront(): StorefrontContextValue | null {
  return useContext(StorefrontContext);
}
