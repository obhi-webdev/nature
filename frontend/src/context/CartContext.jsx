import {
  createContext,
  useContext,
  useState,
  useEffect
} from "react";

const CartContext = createContext(null);
const STORAGE_KEY = "arisha_natural_cart";

function readCart() {
  try {
    const value = Number(localStorage.getItem(STORAGE_KEY));
    return Number.isInteger(value) && value > 0 && value <= 100
      ? value
      : 0;
  } catch {
    return 0;
  }
}

export function CartProvider({ children }) {
  const [quantity, setQuantity] = useState(readCart);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, String(quantity));
    } catch {}
  }, [quantity]);

  const addItem = (amount, max = 100) => {
    setQuantity(current =>
      Math.min(current + amount, max)
    );
  };

  const replaceCart = (amount) => {
    if (Number.isInteger(amount) && amount >= 0 && amount <= 100) {
      setQuantity(amount);
    }
  };

  const clearCart = () => setQuantity(0);

  return (
    <CartContext.Provider value={{
      quantity,
      addItem,
      replaceCart,
      clearCart
    }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
