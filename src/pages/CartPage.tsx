import React from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { ProductImage } from '../components/ProductImage';
import { useStore } from '../context/StoreContext';
import { formatBDT, getEffectivePrice } from '../utils/format';

interface CartPageProps {
  onNavigate: (path: string) => void;
}

export const CartPage: React.FC<CartPageProps> = ({ onNavigate }) => {
  const { products, cart, cartSubtotal, settings, updateCartQuantity, removeFromCart, clearCart } =
    useStore();

  const resolvedItems = cart
    .map((ci) => {
      const product = products.find((p) => p.id === ci.productId);
      if (!product) return null;
      return { ...ci, product, unitPrice: getEffectivePrice(product) };
    })
    .filter((i): i is NonNullable<typeof i> => i !== null);

  if (resolvedItems.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
          <ShoppingBag className="w-8 h-8 text-slate-400" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Your shopping cart is empty</h1>
        <p className="text-sm text-slate-500 mt-1">
          Explore our curated winter wear, organic dates & nuts, and smart electronics.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/shop')}
          className="mt-6 px-6 py-3 rounded-xl bg-[#f85606] hover:bg-[#e04c04] text-white text-sm font-bold cursor-pointer"
        >
          Browse All Products
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Shopping Cart ({resolvedItems.reduce((s, i) => s + i.quantity, 0)} items)
        </h1>
        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
        >
          Clear Cart
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-3">
          {resolvedItems.map(({ product, quantity, variant, unitPrice }) => (
            <div
              key={`${product.id}-${variant || 'default'}`}
              className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-4"
            >
              <button
                type="button"
                onClick={() => onNavigate(`/product-detail/${product.slug}`)}
                className="w-24 h-24 rounded-xl overflow-hidden bg-slate-50 shrink-0 cursor-pointer"
              >
                <ProductImage src={product.image} alt={product.title} className="w-full h-full object-cover" />
              </button>

              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-semibold text-emerald-700">{product.brand}</p>
                <button
                  type="button"
                  onClick={() => onNavigate(`/product-detail/${product.slug}`)}
                  className="text-left cursor-pointer"
                >
                  <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 hover:text-[#f85606]">
                    {product.title}
                  </h3>
                </button>
                {variant && <p className="text-xs text-slate-500 mt-0.5">Option: {variant}</p>}
                <p className="font-mono-num text-sm font-bold text-[#f85606] mt-1">
                  {formatBDT(unitPrice)} each
                </p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4">
                <div className="inline-flex items-center border border-slate-200 rounded-xl bg-slate-50">
                  <button
                    type="button"
                    onClick={() => updateCartQuantity(product.id, quantity - 1, variant)}
                    className="w-8 h-8 flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 text-center font-mono-num text-xs font-bold">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateCartQuantity(product.id, quantity + 1, variant)}
                    className="w-8 h-8 flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <span className="font-mono-num text-base font-extrabold text-slate-900 min-w-[76px] text-right">
                  {formatBDT(unitPrice * quantity)}
                </span>

                <button
                  type="button"
                  onClick={() => removeFromCart(product.id, variant)}
                  aria-label={`Remove ${product.title}`}
                  className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 sticky top-24">
          <h2 className="font-display text-base font-bold text-slate-900">Order Summary</h2>
          <div className="space-y-2 text-sm border-b border-slate-100 pb-4">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-mono-num font-bold text-slate-900">
                {formatBDT(cartSubtotal)}
              </span>
            </div>
            <div className="flex justify-between text-xs text-slate-500">
              <span>Delivery</span>
              <span>
                {cartSubtotal >= settings.freeDeliveryThreshold && settings.freeDeliveryThreshold > 0
                  ? 'Free Delivery!'
                  : `${formatBDT(settings.insideDhakaCharge)}–${formatBDT(settings.outsideDhakaCharge)}`}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('/checkout')}
            className="w-full py-3.5 rounded-xl bg-[#f85606] hover:bg-[#e04c04] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/shop')}
            className="w-full py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Continue Shopping
          </button>
        </aside>
      </div>
    </div>
  );
};
