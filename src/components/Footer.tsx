import React from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { sanitizePhone } from '../utils/security';

interface FooterProps {
  onNavigate: (path: string) => void;
  onSelectCategory: (category: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, onSelectCategory }) => {
  const { settings, categories } = useStore();

  return (
    <footer className="bg-[#0a192f] text-slate-300 border-t border-slate-800 pb-28 md:pb-12 pt-10 sm:pt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-slate-800">
          {/* Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#f85606] text-white font-display font-extrabold flex items-center justify-center">
                A
              </div>
              <div>
                <p className="font-display text-base font-bold text-white leading-none">
                  {settings.storeName}
                </p>
                <p className="text-[11px] text-emerald-400 font-medium mt-0.5">
                  {settings.storeNameBn}
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-xs">
              {settings.aboutUs}
            </p>
          </div>

          {/* Categories */}
          <div>
            <h3 className="font-display text-sm font-bold text-white mb-3">Categories</h3>
            <ul className="space-y-2 text-xs">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCategory(cat.name);
                      onNavigate('/shop');
                    }}
                    className="hover:text-[#f85606] transition-colors cursor-pointer"
                  >
                    {cat.name} <span className="text-slate-500">· {cat.nameBn}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer Care */}
          <div>
            <h3 className="font-display text-sm font-bold text-white mb-3">Customer Care</h3>
            <ul className="space-y-2 text-xs">
              <li>
                <button type="button" onClick={() => onNavigate('/shop')} className="hover:text-[#f85606] cursor-pointer">
                  All Products
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/track-order')} className="hover:text-[#f85606] cursor-pointer">
                  Live Order Tracking
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/cart')} className="hover:text-[#f85606] cursor-pointer">
                  Shopping Cart
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/wishlist')} className="hover:text-[#f85606] cursor-pointer">
                  Saved Wishlist
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/account')} className="hover:text-[#f85606] cursor-pointer">
                  My Account
                </button>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="space-y-2.5 text-xs">
            <h3 className="font-display text-sm font-bold text-white mb-3">Contact Us</h3>
            <a
              href={`tel:${sanitizePhone(settings.hotline)}`}
              className="flex items-center gap-2 hover:text-emerald-400"
            >
              <Phone className="w-3.5 h-3.5 text-[#f85606] shrink-0" />
              <span className="font-mono-num">{settings.hotline}</span>
            </a>
            <p className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-[#f85606] shrink-0" />
              <span>{settings.email}</span>
            </p>
            <p className="flex items-start gap-2 text-slate-400">
              <MapPin className="w-3.5 h-3.5 text-[#f85606] shrink-0 mt-0.5" />
              <span>{settings.address}</span>
            </p>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} {settings.storeName}. All rights reserved.
          </p>
          <p>Cash on Delivery · bKash & Nagad Supported</p>
        </div>
      </div>
    </footer>
  );
};
