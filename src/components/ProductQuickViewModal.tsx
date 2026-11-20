import React, { useEffect, useState } from 'react';
import { Minus, Plus, ShieldCheck, ShoppingCart, Truck, X, Zap } from 'lucide-react';
import { Product } from '../types';
import { formatBDT, getDiscountPercent, getEffectivePrice } from '../utils/format';
import { ProductImage } from './ProductImage';

interface ProductQuickViewModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onDirectOrder: (product: Product, quantity: number) => void;
}

export const ProductQuickViewModal: React.FC<ProductQuickViewModalProps> = ({
  product,
  onClose,
  onAddToCart,
  onDirectOrder,
}) => {
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setQuantity(1);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  if (!product) return null;

  const effectivePrice = getEffectivePrice(product);
  const discountPercent = getDiscountPercent(product);
  const savings = product.price - effectivePrice;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quickview-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className="absolute top-3.5 right-3.5 z-10 w-9 h-9 rounded-lg bg-white/90 hover:bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left: Product Visual */}
        <div className="bg-slate-50 relative aspect-[4/3] md:aspect-auto md:h-full">
          <ProductImage
            src={product.image}
            alt={product.title}
            className="w-full h-full object-cover"
          />
          {discountPercent > 0 && (
            <span className="absolute top-4 left-4 px-2.5 py-1 rounded-md bg-amber-500 text-slate-950 text-xs font-bold">
              Save {discountPercent}%
            </span>
          )}
        </div>

        {/* Right: Purchase Module */}
        <div className="p-6 sm:p-7 flex flex-col">
          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium mb-1.5">
            <span className="uppercase tracking-wider">{product.category}</span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-700 font-semibold">In Stock</span>
          </div>

          <h2
            id="quickview-title"
            className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-snug"
          >
            {product.title}
          </h2>

          {product.subtitle && (
            <p className="text-xs text-slate-500 mt-1">{product.subtitle}</p>
          )}

          {/* Price Block */}
          <div className="mt-4 pb-4 border-b border-slate-100 flex flex-wrap items-baseline gap-3">
            <span className="font-mono-num text-2xl font-bold text-slate-900">
              {formatBDT(effectivePrice)}
            </span>
            {discountPercent > 0 && (
              <>
                <span className="font-mono-num text-sm text-slate-400 line-through">
                  {formatBDT(product.price)}
                </span>
                <span className="text-xs font-semibold text-amber-700">
                  Save {formatBDT(savings)}
                </span>
              </>
            )}
          </div>

          <p className="mt-4 text-sm text-slate-600 leading-relaxed">
            {product.description}
          </p>

          {/* Delivery Info */}
          <div className="mt-4 space-y-1.5 text-xs text-slate-600 bg-slate-50 rounded-lg p-3 border border-slate-100">
            <div className="flex items-center gap-2">
              <Truck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Inside Dhaka: ৳60 · Outside Dhaka: ৳120</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Cash on Delivery (COD) available nationwide</span>
            </div>
          </div>

          {/* Quantity & CTAs */}
          <div className="mt-auto pt-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Quantity
              </span>
              <div className="inline-flex items-center border border-slate-200 rounded-lg bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-9 h-9 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-l-lg cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center font-mono-num text-sm font-semibold text-slate-900">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="w-9 h-9 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-r-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onAddToCart(product, quantity);
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-slate-300 bg-white hover:border-slate-900 text-slate-900 text-sm font-semibold transition-colors cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Add to Cart</span>
              </button>

              <button
                type="button"
                onClick={() => onDirectOrder(product, quantity)}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                <span>Order Now · {formatBDT(effectivePrice * quantity)}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
