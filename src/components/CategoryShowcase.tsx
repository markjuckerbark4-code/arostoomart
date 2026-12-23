import React from 'react';
import { useStore } from '../context/StoreContext';
import { Product } from '../types';
import { ProductImage } from './ProductImage';

interface CategoryShowcaseProps {
  products: Product[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

export const CategoryShowcase: React.FC<CategoryShowcaseProps> = ({
  products,
  selectedCategory,
  onSelectCategory,
}) => {
  const { categories } = useStore();
  const orderedCategories = [...categories].sort((a, b) => a.order - b.order);

  if (orderedCategories.length === 0) return null;

  return (
    <section
      aria-label="Shop by Category"
      className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-2 sm:pt-3 pb-2"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {orderedCategories.map((cat) => {
          const count = products.filter((p) => p.category === cat.name).length;
          const isSelected = selectedCategory === cat.name;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(isSelected ? 'All' : cat.name)}
              className={`group flex items-center gap-2.5 sm:gap-3.5 p-2.5 sm:p-3 rounded-xl border text-left transition-all cursor-pointer active:scale-[0.98] ${
                isSelected
                  ? 'bg-emerald-50/70 border-emerald-600 ring-1 ring-emerald-600'
                  : 'bg-slate-50/80 border-slate-200/90 hover:bg-white hover:border-slate-300 hover:shadow-xs'
              }`}
            >
              <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-lg overflow-hidden bg-white border border-slate-200/80 shrink-0">
                <ProductImage
                  src={cat.image}
                  alt={cat.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-xs sm:text-sm font-bold text-slate-900 truncate leading-tight">
                  {cat.name}
                </p>
                <p className="text-[10.5px] sm:text-[11px] text-slate-500 truncate mt-0.5 leading-tight">
                  {cat.nameBn ? `${cat.nameBn}` : `${count} items`}
                </p>
                {cat.nameBn && (
                  <p className="text-[10px] font-semibold text-emerald-700 mt-0.5 tabular-nums">
                    {count} items
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
