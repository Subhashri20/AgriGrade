import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const [cart, setCart] = useState({
    items: [],
    itemCount: 0,
    totalQuantityKg: 0,
    subtotal: 0,
    deliveryCharge: 0,
    freeDeliveryThreshold: 2000,
    totalAmount: 0,
  });
  const [loading, setLoading] = useState(false);

  const fetchCart = useCallback(async () => {
    if (!user || user.role !== 'buyer') {
      setCart({
        items: [],
        itemCount: 0,
        totalQuantityKg: 0,
        subtotal: 0,
        deliveryCharge: 0,
        freeDeliveryThreshold: 2000,
        totalAmount: 0,
      });
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get('/cart');
      if (data?.success) setCart(data.cart);
    } catch {
      // ignore if session unavailable
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addToCart = async (cropId, quantityKg = 1) => {
    const { data } = await api.post('/cart', { cropId, quantityKg });
    if (data?.cart) setCart(data.cart);
    return data;
  };

  const updateCartItem = async (itemId, quantityKg) => {
    const { data } = await api.put(`/cart/${itemId}`, { quantityKg });
    if (data?.cart) setCart(data.cart);
    return data;
  };

  const removeCartItem = async (itemId) => {
    const { data } = await api.delete(`/cart/${itemId}`);
    if (data?.cart) setCart(data.cart);
    return data;
  };

  const clearCart = async () => {
    const { data } = await api.delete('/cart');
    if (data?.cart) setCart(data.cart);
    return data;
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        fetchCart,
        addToCart,
        updateCartItem,
        removeCartItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
