import React, { useEffect } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatBDT, getEffectivePrice } from '../utils/format';
import { ProductImage } from './ProductImage';

interface CartCheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (path: string) => void;
}

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  isOpen,
  onClose,
  onNavigate,
}) => {
  const { products, cart, cartSubtotal, settings, updateCartQuantity, removeFromCart } = useStore();

  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const resolvedItems = cart
    .map((ci) => {
      const product = products.find((p) => p.id === ci.productId);
      if (!product) return null;
      return { ...ci, product, unitPrice: getEffectivePrice(product) };
    })
    .filter((i): i is NonNullable<typeof i> => i !== null);

  const remainingForFree =
    settings.freeDeliveryThreshold > 0
      ? Math.max(0, settings.freeDeliveryThreshold - cartSubtotal)
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart Drawer"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#f85606]" />
            <h2 className="font-display text-base font-bold text-slate-900">
              Shopping Cart ({cart.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Delivery Progress */}
        {resolvedItems.length > 0 && settings.freeDeliveryThreshold > 0 && (
          <div className="px-5 py-3 bg-emerald-50 border-b border-emerald-100 text-xs">
            {remainingForFree === 0 ? (
              <p className="font-bold text-emerald-800">
                Congratulations! You unlocked FREE delivery.
              </p>
            ) : (
              <p className="text-emerald-900">
                Add <span className="font-mono-num font-bold">{formatBDT(remainingForFree)}</span>{' '}
                more for Free Delivery!
              </p>
            )}
            <div className="h-1.5 bg-emerald-200/70 rounded-full mt-2 overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all"
                style={{
                  width: `${Math.min(100, (cartSubtotal / settings.freeDeliveryThreshold) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {resolvedItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-12 h-12 text-slate-300 mb-3" />
              <h3 className="font-display text-base font-bold text-slate-900">Your cart is empty</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Browse winter wear, organic dates & nuts, or smart electronics to fill your bag.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('/shop');
                }}
                className="mt-5 px-5 py-2.5 rounded-xl bg-[#f85606] hover:bg-[#e04c04] text-white text-xs font-bold cursor-pointer"
              >
                Start Shopping
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {resolvedItems.map(({ product, quantity, variant, unitPrice }) => (
                <div
                  key={`${product.id}-${variant || 'default'}`}
                  className="flex gap-3 p-3 rounded-xl border border-slate-200 bg-white"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate(`/product-detail/${product.slug}`);
                    }}
                    className="w-16 h-16 rounded-lg overflow-hidden bg-slate-50 shrink-0 cursor-pointer"
                  >
                    <ProductImage src={product.image} alt={product.title} className="w-full h-full object-cover" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-xs font-bold text-slate-900 line-clamp-2">
                        {product.title}
                      </h4>
                      <button
                        type="button"
                        onClick={() => removeFromCart(product.id, variant)}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {variant && <p className="text-[11px] text-slate-500 mt-0.5">{variant}</p>}
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center border border-slate-200 rounded-md bg-slate-50">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(product.id, quantity - 1, variant)}
                          className="w-7 h-7 flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center font-mono-num text-xs font-bold">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(product.id, quantity + 1, variant)}
                          className="w-7 h-7 flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="font-mono-num text-sm font-bold text-[#f85606]">
                        {formatBDT(unitPrice * quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {resolvedItems.length > 0 && (
          <div className="px-5 py-4 border-t border-slate-200 bg-slate-50 space-y-3 shrink-0">
            <div className="flex justify-between items-baseline">
              <span className="text-sm font-semibold text-slate-600">Subtotal</span>
              <span className="font-mono-num text-lg font-extrabold text-slate-900">
                {formatBDT(cartSubtotal)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('/cart');
                }}
                className="py-2.5 rounded-xl border border-slate-300 bg-white hover:border-slate-900 text-slate-900 text-xs font-bold cursor-pointer"
              >
                View Cart Page
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('/checkout');
                }}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#f85606] hover:bg-[#e04c04] text-white text-xs font-bold cursor-pointer"
              >
                <span>Checkout</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
