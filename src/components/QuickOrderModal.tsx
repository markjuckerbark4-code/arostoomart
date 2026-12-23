import React, { useEffect, useState } from 'react';
import {
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  Truck,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { DeliveryZone, Order, PaymentMethod, Product } from '../types';
import { calculateDeliveryCharge, formatBDT, getEffectivePrice } from '../utils/format';
import { buildWhatsAppUrl, sanitizePhone } from '../utils/security';
import { ProductImage } from './ProductImage';

interface QuickOrderModalProps {
  product: Product | null;
  initialQuantity?: number;
  initialVariant?: string;
  onClose: () => void;
  onOrderSuccess: (order: Order) => void;
}

export const QuickOrderModal: React.FC<QuickOrderModalProps> = ({
  product,
  initialQuantity = 1,
  initialVariant,
  onClose,
  onOrderSuccess,
}) => {
  const { settings, placeOrder } = useStore();

  const [quantity, setQuantity] = useState(initialQuantity);
  const [selectedVariant, setSelectedVariant] = useState(initialVariant || '');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [deliveryZone, setDeliveryZone] = useState<DeliveryZone>('inside_dhaka');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!product) return;
    setQuantity(Math.max(1, Math.min(product.stock || 1, initialQuantity)));
    setSelectedVariant(initialVariant || product.variants?.[0] || '');
    setError('');
  }, [product, initialQuantity, initialVariant]);

  useEffect(() => {
    if (!product) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [product, onClose]);

  if (!product) return null;

  const unitPrice = getEffectivePrice(product);
  const subtotal = unitPrice * quantity;
  const deliveryCharge = calculateDeliveryCharge(subtotal, deliveryZone, settings);
  const total = subtotal + deliveryCharge;
  const isOutOfStock = product.stock <= 0;

  const waText = `Hello ${settings.storeName}, I want to order:\n• ${product.title}${selectedVariant ? ` (${selectedVariant})` : ''}\n• Qty: ${quantity}\n• Total: ${formatBDT(total)}\n• Link: ${window.location.origin}/product-detail/${product.slug}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isOutOfStock) {
      setError('This item is currently out of stock.');
      return;
    }
    if (customerName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    const cleanPhone = phone.replace(/[\s-]/g, '');
    if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(cleanPhone)) {
      setError('Please enter a valid 11-digit Bangladeshi mobile number (01XXXXXXXXX).');
      return;
    }
    if (address.trim().length < 6) {
      setError('Please provide your complete delivery address.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await placeOrder({
        customerName,
        phone: cleanPhone,
        address,
        note,
        deliveryZone,
        paymentMethod,
        directItem: {
          productId: product.id,
          quantity,
          variant: selectedVariant || undefined,
        },
      });
      if (order) {
        onClose();
        onOrderSuccess(order);
      } else {
        setError('Could not place order. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="1-Click Quick Order"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#0a192f] text-white flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-display text-base font-bold">1-Click Quick Order</h2>
            <p className="text-[11px] text-slate-300">
              No login required · Instant confirmation SMS
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick order modal"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Product Summary Card */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3.5">
            <div className="w-16 h-16 rounded-lg overflow-hidden bg-white border border-slate-200 shrink-0">
              <ProductImage
                src={product.image}
                alt={product.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-semibold text-emerald-700">{product.brand}</p>
              <h3 className="text-sm font-bold text-slate-900 line-clamp-1">{product.title}</h3>
              <p className="font-mono-num text-sm font-extrabold text-[#f85606] mt-0.5">
                {formatBDT(unitPrice)}
                {product.discountPrice && (
                  <span className="ml-1.5 text-xs font-normal text-slate-400 line-through">
                    {formatBDT(product.price)}
                  </span>
                )}
              </p>
            </div>
            <div className="inline-flex items-center border border-slate-200 rounded-lg bg-white shrink-0">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-8 h-8 flex items-center justify-center text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-7 text-center font-mono-num text-xs font-bold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                aria-label="Increase quantity"
                className="w-8 h-8 flex items-center justify-center text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Optional Variant Picker */}
          {product.variants && product.variants.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {product.variants.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setSelectedVariant(v)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                    selectedVariant === v
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          )}

          {/* Customer Inputs */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name*</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="আপনার পূর্ণ নাম / Full Name"
                  className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#f85606] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                11-Digit Mobile Number*{' '}
                <span className="text-[11px] font-normal text-emerald-700">
                  (Order SMS confirmation)
                </span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full pl-9 pr-3 py-2.5 text-sm font-mono-num rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#f85606] focus:outline-none"
                />
              </div>
            </div>

            {/* Delivery Area Cards */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5">
                <Truck className="w-3.5 h-3.5 text-[#f85606]" />
                <span>Delivery Area</span>
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setDeliveryZone('inside_dhaka')}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                    deliveryZone === 'inside_dhaka'
                      ? 'border-[#f85606] bg-orange-50/70 ring-1 ring-[#f85606]'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <p className="text-xs font-bold text-slate-900">Inside Dhaka</p>
                  <p className="text-[11px] text-slate-500">{settings.insideDhakaEta}</p>
                  <p className="font-mono-num text-sm font-extrabold text-[#f85606] mt-0.5">
                    {formatBDT(settings.insideDhakaCharge)}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setDeliveryZone('outside_dhaka')}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                    deliveryZone === 'outside_dhaka'
                      ? 'border-[#f85606] bg-orange-50/70 ring-1 ring-[#f85606]'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <p className="text-xs font-bold text-slate-900">Outside Dhaka</p>
                  <p className="text-[11px] text-slate-500">{settings.outsideDhakaEta}</p>
                  <p className="font-mono-num text-sm font-extrabold text-[#f85606] mt-0.5">
                    {formatBDT(settings.outsideDhakaCharge)}
                  </p>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Delivery Address*
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <textarea
                  rows={2}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House, Road, Area, Thana, District"
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#f85606] focus:outline-none resize-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Delivery Note (Optional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Call before arriving"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#f85606] focus:outline-none"
              />
            </div>

            {/* Payment Method */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5">
                <Wallet className="w-3.5 h-3.5 text-emerald-600" />
                <span>Payment Method</span>
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cod')}
                  className={`p-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                    paymentMethod === 'cod'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-600'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  Cash on Delivery (COD)
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('bkash_nagad')}
                  className={`p-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                    paymentMethod === 'bkash_nagad'
                      ? 'border-pink-600 bg-pink-50 text-pink-900 ring-1 ring-pink-600'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  bKash / Nagad
                </button>
              </div>
            </div>
          </div>

          {/* Live Price Summary */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal ({quantity} item)</span>
              <span className="font-mono-num font-semibold">{formatBDT(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Delivery Charge</span>
              <span className="font-mono-num font-semibold text-emerald-700">
                {deliveryCharge === 0 ? 'Free' : formatBDT(deliveryCharge)}
              </span>
            </div>
            <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-1.5 border-t border-slate-200">
              <span>Grand Total</span>
              <span className="font-mono-num text-[#f85606]">{formatBDT(total)}</span>
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || isOutOfStock}
            className="w-full py-3 rounded-xl bg-[#f85606] hover:bg-[#e04c04] disabled:opacity-60 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
          >
            {submitting ? 'Confirming Order...' : `Confirm Order — ${formatBDT(total)}`}
          </button>

          {/* Secondary Quick Contact Buttons */}
          <div className="grid grid-cols-2 gap-2.5">
            <a
              href={buildWhatsAppUrl(settings.whatsapp, waText)}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 rounded-xl bg-[#10b981] hover:bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp Order</span>
            </a>
            <a
              href={`tel:${sanitizePhone(settings.hotline)}`}
              className="py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Phone className="w-4 h-4" />
              <span>Direct Call</span>
            </a>
          </div>
        </form>
      </div>
    </div>
  );
};
