import React, { useState } from 'react';
import { ArrowLeft, MapPin, Phone, Ticket, Truck, User, Wallet } from 'lucide-react';
import { ProductImage } from '../components/ProductImage';
import { useStore } from '../context/StoreContext';
import { DeliveryZone, Order, PaymentMethod } from '../types';
import { calculateDeliveryCharge, formatBDT, getEffectivePrice } from '../utils/format';

interface CheckoutPageProps {
  onNavigate: (path: string) => void;
  onOrderSuccess: (order: Order) => void;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({ onNavigate, onOrderSuccess }) => {
  const { products, cart, cartSubtotal, settings, customerProfile, validateCoupon, placeOrder } =
    useStore();

  const [customerName, setCustomerName] = useState(customerProfile?.name || '');
  const [phone, setPhone] = useState(customerProfile?.phone || '');
  const [address, setAddress] = useState(customerProfile?.address || '');
  const [note, setNote] = useState('');
  const [deliveryZone, setDeliveryZone] = useState<DeliveryZone>('inside_dhaka');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [couponMsg, setCouponMsg] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
        <h1 className="font-display text-2xl font-bold text-slate-900">Nothing to checkout yet</h1>
        <button
          type="button"
          onClick={() => onNavigate('/shop')}
          className="mt-5 px-6 py-3 rounded-xl bg-[#f85606] text-white text-sm font-bold cursor-pointer"
        >
          Browse Products
        </button>
      </div>
    );
  }

  const couponEval = appliedCoupon
    ? validateCoupon(appliedCoupon, cartSubtotal)
    : { coupon: null, discount: 0 };
  const discountAmount = couponEval.discount || 0;
  const discountedSubtotal = Math.max(0, cartSubtotal - discountAmount);
  const deliveryCharge = calculateDeliveryCharge(discountedSubtotal, deliveryZone, settings);
  const grandTotal = discountedSubtotal + deliveryCharge;

  const handleApplyCoupon = () => {
    setCouponMsg('');
    const result = validateCoupon(couponInput, cartSubtotal);
    if (result.error) {
      setAppliedCoupon('');
      setCouponMsg(result.error);
    } else if (result.coupon) {
      setAppliedCoupon(result.coupon.code);
      setCouponMsg(`Applied ${result.coupon.code}: -${formatBDT(result.discount)}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (customerName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    const cleanPhone = phone.replace(/[\s-]/g, '');
    if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(cleanPhone)) {
      setError('Please enter a valid 11-digit Bangladeshi mobile number.');
      return;
    }
    if (address.trim().length < 6) {
      setError('Please provide your full delivery address.');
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
        couponCode: appliedCoupon || undefined,
      });
      if (order) {
        onOrderSuccess(order);
        onNavigate(`/order-confirmation/${order.orderNumber}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <button
            type="button"
            onClick={() => onNavigate('/cart')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#f85606] mb-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Cart</span>
          </button>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">Checkout</h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form Fields */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-base font-bold text-slate-900">Delivery Information</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name*</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-[#f85606]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mobile Number (11-digit)*
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full pl-9 pr-3 py-2.5 text-sm font-mono-num rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-[#f85606]"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2">
              <Truck className="w-4 h-4 text-[#f85606]" />
              <span>Delivery Zone</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDeliveryZone('inside_dhaka')}
                className={`p-3.5 rounded-xl border text-left cursor-pointer ${
                  deliveryZone === 'inside_dhaka'
                    ? 'border-[#f85606] bg-orange-50/70 ring-1 ring-[#f85606]'
                    : 'border-slate-200'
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
                className={`p-3.5 rounded-xl border text-left cursor-pointer ${
                  deliveryZone === 'outside_dhaka'
                    ? 'border-[#f85606] bg-orange-50/70 ring-1 ring-[#f85606]'
                    : 'border-slate-200'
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
                rows={3}
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House, Road, Area, Thana, District"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-[#f85606]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Order Note (Optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Preferred delivery time or landmark"
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2">
              <Wallet className="w-4 h-4 text-emerald-600" />
              <span>Payment Method</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('cod')}
                className={`p-3 rounded-xl border text-xs font-bold cursor-pointer ${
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
                className={`p-3 rounded-xl border text-xs font-bold cursor-pointer ${
                  paymentMethod === 'bkash_nagad'
                    ? 'border-pink-600 bg-pink-50 text-pink-900 ring-1 ring-pink-600'
                    : 'border-slate-200 text-slate-700'
                }`}
              >
                bKash / Nagad
              </button>
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
        </div>

        {/* Summary Column */}
        <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5 sticky top-24">
          <h2 className="font-display text-base font-bold text-slate-900">Your Order</h2>

          <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
            {resolvedItems.map(({ product, quantity, variant, unitPrice }) => (
              <div key={`${product.id}-${variant || 'd'}`} className="flex items-center gap-3 text-xs">
                <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-50 shrink-0">
                  <ProductImage src={product.image} alt={product.title} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-900 truncate">{product.title}</p>
                  <p className="text-slate-500">
                    {variant ? `${variant} · ` : ''}Qty {quantity}
                  </p>
                </div>
                <span className="font-mono-num font-bold text-slate-900">
                  {formatBDT(unitPrice * quantity)}
                </span>
              </div>
            ))}
          </div>

          {/* Coupon Input */}
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Ticket className="w-3.5 h-3.5 text-[#f85606]" />
              <span>Voucher / Coupon Code</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="e.g. WELCOME100"
                className="flex-1 px-3 py-2 text-xs font-mono font-bold uppercase rounded-xl border border-slate-200 bg-slate-50"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                Apply
              </button>
            </div>
            {couponMsg && (
              <p className={`text-xs font-medium ${appliedCoupon ? 'text-emerald-700' : 'text-rose-600'}`}>
                {couponMsg}
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-slate-200 space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-mono-num">{formatBDT(cartSubtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount ({appliedCoupon})</span>
                <span className="font-mono-num">-{formatBDT(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Delivery Charge</span>
              <span className="font-mono-num font-semibold text-emerald-700">
                {deliveryCharge === 0 ? 'Free' : formatBDT(deliveryCharge)}
              </span>
            </div>
            <div className="flex justify-between text-lg font-extrabold text-slate-900 pt-2 border-t border-slate-200">
              <span>Grand Total</span>
              <span className="font-mono-num text-[#f85606]">{formatBDT(grandTotal)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-[#f85606] hover:bg-[#e04c04] disabled:opacity-60 text-white text-sm font-extrabold shadow-sm cursor-pointer"
          >
            {submitting ? 'Placing Order...' : `Confirm Order — ${formatBDT(grandTotal)}`}
          </button>
        </aside>
      </form>
    </div>
  );
};
