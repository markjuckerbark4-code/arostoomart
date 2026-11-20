import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  Minus,
  Phone,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  User,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { DeliveryZone, Order } from '../types';
import { formatBDT, getEffectivePrice } from '../utils/format';
import { ProductImage } from './ProductImage';

interface CartCheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    products,
    cart,
    cartSubtotal,
    updateCartQuantity,
    removeFromCart,
    placeOrder,
  } = useStore();

  const [deliveryZone, setDeliveryZone] = useState<DeliveryZone>('inside_dhaka');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [formError, setFormError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const deliveryCharge = deliveryZone === 'inside_dhaka' ? 60 : 120;
  const grandTotal = cartSubtotal + (cart.length > 0 ? deliveryCharge : 0);

  const resolvedCartItems = cart
    .map((ci) => {
      const product = products.find((p) => p.id === ci.productId);
      if (!product) return null;
      return { ...ci, product, unitPrice: getEffectivePrice(product) };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (resolvedCartItems.length === 0) {
      setFormError('Your cart is empty.');
      return;
    }
    if (customerName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    const cleanPhone = phone.replace(/[\s-]/g, '');
    if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(cleanPhone) && cleanPhone.length < 10) {
      setFormError('Please enter a valid 11-digit mobile number (e.g. 017XXXXXXXX).');
      return;
    }
    if (address.trim().length < 6) {
      setFormError('Please provide your full street/area delivery address.');
      return;
    }

    const order = placeOrder({
      customerName,
      phone: cleanPhone,
      address,
      deliveryZone,
    });

    if (order) {
      setConfirmedOrder(order);
      setCustomerName('');
      setPhone('');
      setAddress('');
    }
  };

  const handleCloseDrawer = () => {
    setConfirmedOrder(null);
    setFormError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart and Cash on Delivery Checkout"
      onClick={handleCloseDrawer}
    >
      <div
        className="w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-emerald-600" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              {confirmedOrder ? 'Order Confirmed' : 'Your Cart & Checkout'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleCloseDrawer}
            aria-label="Close cart drawer"
            className="w-9 h-9 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {confirmedOrder ? (
            /* Order Confirmation Receipt */
            <div className="space-y-5">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 text-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2.5" />
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  Cash on Delivery Order Placed
                </p>
                <h3 className="font-display text-xl font-bold text-slate-900 mt-1">
                  Thank you, {confirmedOrder.customerName}
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Your order has been received and is queued for dispatch.
                </p>
                <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-white border border-emerald-200 text-sm font-mono-num font-bold text-slate-900">
                  <span>Order ID:</span>
                  <span className="text-emerald-700">{confirmedOrder.id}</span>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/70">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Delivery Receipt
                </h4>
                <div className="text-sm space-y-1 text-slate-700">
                  <p>
                    <span className="text-slate-500">Phone:</span>{' '}
                    <span className="font-mono-num font-medium">{confirmedOrder.phone}</span>
                  </p>
                  <p>
                    <span className="text-slate-500">Zone:</span>{' '}
                    <span className="font-medium">
                      {confirmedOrder.deliveryZone === 'inside_dhaka'
                        ? 'Inside Dhaka'
                        : 'Outside Dhaka'}
                    </span>
                  </p>
                  <p>
                    <span className="text-slate-500">Address:</span>{' '}
                    <span>{confirmedOrder.address}</span>
                  </p>
                </div>

                <div className="border-t border-slate-200 pt-3 space-y-2">
                  {confirmedOrder.items.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="text-slate-700 truncate pr-3">
                        {item.title} × {item.quantity}
                      </span>
                      <span className="font-mono-num font-medium text-slate-900 shrink-0">
                        {formatBDT(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-slate-200 pt-3 space-y-1.5 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span className="font-mono-num">{formatBDT(confirmedOrder.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Delivery Charge</span>
                    <span className="font-mono-num">
                      {formatBDT(confirmedOrder.deliveryCharge)}
                    </span>
                  </div>
                  <div className="flex justify-between font-bold text-slate-900 text-base pt-1">
                    <span>Payable on Delivery</span>
                    <span className="font-mono-num text-emerald-700">
                      {formatBDT(confirmedOrder.total)}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseDrawer}
                className="w-full py-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          ) : resolvedCartItems.length === 0 ? (
            /* Empty Cart State */
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
                <ShoppingBag className="w-7 h-7 text-slate-400" />
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                Your cart is empty
              </h3>
              <p className="text-sm text-slate-500 mt-1 max-w-xs">
                Add winter apparel, fresh dates, or electronics to begin your Cash on Delivery order.
              </p>
              <button
                type="button"
                onClick={handleCloseDrawer}
                className="mt-6 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Browse Products
              </button>
            </div>
          ) : (
            /* Active Cart Items + COD Checkout Form */
            <div className="space-y-6">
              {/* Item List */}
              <div className="space-y-3">
                {resolvedCartItems.map(({ product, quantity, unitPrice }) => (
                  <div
                    key={product.id}
                    className="flex gap-3.5 p-3 rounded-xl border border-slate-200 bg-white"
                  >
                    <div className="w-20 h-16 rounded-lg overflow-hidden bg-slate-50 shrink-0">
                      <ProductImage
                        src={product.image}
                        alt={product.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-semibold text-slate-900 line-clamp-1">
                          {product.title}
                        </h4>
                        <button
                          type="button"
                          onClick={() => removeFromCart(product.id)}
                          aria-label={`Remove ${product.title}`}
                          className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-500 font-mono-num mt-0.5">
                        {formatBDT(unitPrice)} each
                      </p>

                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center border border-slate-200 rounded-md bg-slate-50">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(product.id, quantity - 1)}
                            aria-label="Decrease quantity"
                            className="w-7 h-7 flex items-center justify-center text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-7 text-center font-mono-num text-xs font-semibold text-slate-900">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(product.id, quantity + 1)}
                            aria-label="Increase quantity"
                            className="w-7 h-7 flex items-center justify-center text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <span className="font-mono-num text-sm font-bold text-slate-900">
                          {formatBDT(unitPrice * quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Delivery Charge Selector */}
              <div className="space-y-2.5 pt-2 border-t border-slate-200">
                <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-700">
                  <Truck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Delivery Zone</span>
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDeliveryZone('inside_dhaka')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      deliveryZone === 'inside_dhaka'
                        ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <p className="text-xs font-semibold text-slate-900">Inside Dhaka</p>
                    <p className="font-mono-num text-sm font-bold text-emerald-700 mt-0.5">
                      ৳60
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeliveryZone('outside_dhaka')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      deliveryZone === 'outside_dhaka'
                        ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <p className="text-xs font-semibold text-slate-900">Outside Dhaka</p>
                    <p className="font-mono-num text-sm font-bold text-emerald-700 mt-0.5">
                      ৳120
                    </p>
                  </button>
                </div>
              </div>

              {/* Cash on Delivery Form */}
              <form
                id="cod-checkout-form"
                onSubmit={handleCheckoutSubmit}
                className="space-y-3.5 pt-2 border-t border-slate-200"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Cash on Delivery Details
                  </h3>
                  <span className="text-xs font-semibold text-amber-700">Pay on arrival</span>
                </div>

                <div>
                  <label
                    htmlFor="cod-name"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Customer Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="cod-name"
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Tariqul Islam"
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="cod-phone"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="cod-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full pl-9 pr-3 py-2.5 text-sm font-mono-num rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="cod-address"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Full Delivery Address
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <textarea
                      id="cod-address"
                      rows={2}
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="House, Road, Area, District"
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15 resize-none"
                    />
                  </div>
                </div>

                {formError && (
                  <p className="text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                    {formError}
                  </p>
                )}
              </form>
            </div>
          )}
        </div>

        {/* Sticky Order Summary Footer */}
        {!confirmedOrder && resolvedCartItems.length > 0 && (
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 shrink-0 space-y-3">
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono-num font-medium">{formatBDT(cartSubtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>
                  Delivery ({deliveryZone === 'inside_dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'})
                </span>
                <span className="font-mono-num font-medium">{formatBDT(deliveryCharge)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 pt-1.5 border-t border-slate-200">
                <span>Total (Cash on Delivery)</span>
                <span className="font-mono-num text-emerald-700">{formatBDT(grandTotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              form="cod-checkout-form"
              className="w-full py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-sm font-semibold transition-all cursor-pointer shadow-sm"
            >
              Confirm COD Order · {formatBDT(grandTotal)}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
