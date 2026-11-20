import React from 'react';
import { CategoryFilter, Product, ProductCategory } from '../types';

interface CategoryShowcaseProps {
  products: Product[];
  selectedCategory: CategoryFilter;
  onSelectCategory: (category: CategoryFilter) => void;
}

const CATEGORY_CARDS: Array<{
  category: ProductCategory;
  bengali: string;
  image: string;
}> = [
  {
    category: 'Winter Fashion',
    bengali: 'শীতের পোশাক ও শাল',
    image: '/src/assets/images/prod_merino_jacket_1795185378161.jpg',
  },
  {
    category: 'Dates & Nuts',
    bengali: 'খেজুর ও বাদাম',
    image: '/src/assets/images/prod_ajwa_dates_1795185384039.jpg',
  },
  {
    category: 'Electronics',
    bengali: 'স্মার্ট ইলেকট্রনিক্স',
    image: '/src/assets/images/prod_anc_headphones_1795185378784.jpg',
  },
  {
    category: 'Combo Offers',
    bengali: 'স্পেশাল কম্বো অফার',
    image: '/src/assets/images/prod_tech_combo_1795185378054.jpg',
  },
];

export const CategoryShowcase: React.FC<CategoryShowcaseProps> = ({
  products,
  selectedCategory,
  onSelectCategory,
}) => {
  return (
    <section
      aria-label="Shop by Category"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 pb-2"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {CATEGORY_CARDS.map((item) => {
          const count = products.filter((p) => p.category === item.category).length;
          const isSelected = selectedCategory === item.category;

          return (
            <button
              key={item.category}
              type="button"
              onClick={() =>
                onSelectCategory(isSelected ? 'All' : item.category)
              }
              className={`group flex items-center gap-3.5 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                isSelected
                  ? 'bg-emerald-50/70 border-emerald-600 ring-1 ring-emerald-600'
                  : 'bg-slate-50/80 border-slate-200/90 hover:bg-white hover:border-slate-300 hover:shadow-xs'
              }`}
            >
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg overflow-hidden bg-white border border-slate-200/80 shrink-0">
                <img
                  src={item.image}
                  alt={item.category}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="min-w-0">
                <p className="font-display text-xs sm:text-sm font-bold text-slate-900 truncate">
                  {item.category}
                </p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {item.bengali} · {count} items
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
