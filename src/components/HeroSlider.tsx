import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Zap } from 'lucide-react';
import { HERO_SLIDES } from '../data/initialData';
import { Product } from '../types';
import { formatBDT, getEffectivePrice } from '../utils/format';
import { ProductImage } from './ProductImage';

interface HeroSliderProps {
  onSelectCategory: (category: string) => void;
  featuredComboProduct?: Product;
  onQuickOrderProduct?: (product: Product) => void;
  onOpenProduct?: (slug: string) => void;
}

export const HeroSlider: React.FC<HeroSliderProps> = ({
  onSelectCategory,
  featuredComboProduct,
  onQuickOrderProduct,
  onOpenProduct,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const currentSlide = HERO_SLIDES[activeIndex];

  return (
    <section
      aria-label="Featured Collections"
      className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-6 pb-3 sm:pb-4"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-5 items-stretch">
        {/* Main Promotional Slider (8 columns) */}
        <div className="lg:col-span-8 relative overflow-hidden rounded-2xl bg-slate-900 border border-slate-200/80 min-h-[265px] sm:min-h-[420px] flex flex-col justify-between">
          {HERO_SLIDES.map((slide, index) => (
            <div
              key={slide.id}
              aria-hidden={index !== activeIndex}
              className={`absolute inset-0 transition-opacity duration-500 ease-out ${
                index === activeIndex ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              <img
                src={slide.image}
                alt={slide.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-slate-950/70 to-slate-950/20" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-transparent" />
            </div>
          ))}

          {/* Top Controls Row */}
          <div className="relative z-10 flex items-center justify-between px-4 pt-4 sm:px-10 sm:pt-8 gap-2">
            <span className="text-[11px] sm:text-xs font-semibold tracking-wide text-amber-400 truncate">
              {currentSlide.kicker}
              <span aria-hidden="true" className="mx-1.5 sm:mx-2 text-slate-500">
                ·
              </span>
              <span className="text-emerald-400">{currentSlide.accentNote}</span>
            </span>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous slide"
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-slate-950/60 hover:bg-slate-950/90 text-white border border-white/15 flex items-center justify-center transition-colors cursor-pointer backdrop-blur-sm active:scale-95"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next slide"
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-slate-950/60 hover:bg-slate-950/90 text-white border border-white/15 flex items-center justify-center transition-colors cursor-pointer backdrop-blur-sm active:scale-95"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Bottom Editorial Content & Slide Switcher */}
          <div className="relative z-10 px-4 pb-4 pt-8 sm:px-10 sm:pb-8 sm:pt-12">
            <h1
              className="font-display text-xl sm:text-4xl lg:text-[2.6rem] font-extrabold text-white leading-[1.14] tracking-tight max-w-xl"
              style={{ textWrap: 'balance' }}
            >
              {currentSlide.title}
            </h1>

            <p className="text-xs sm:text-base text-slate-200 leading-relaxed max-w-lg mt-2 mb-4 sm:mt-3 sm:mb-6 line-clamp-2 sm:line-clamp-none">
              {currentSlide.subtitle}
            </p>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onSelectCategory(currentSlide.category)}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-4 py-2.5 sm:px-5 sm:py-3 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-bold hover:bg-emerald-500 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
              >
                <span>{currentSlide.ctaLabel}</span>
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>

              {/* Mobile compact dots */}
              <div className="flex sm:hidden items-center gap-1.5 shrink-0">
                {HERO_SLIDES.map((slide, index) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActiveIndex(index)}
                    aria-label={`Show ${slide.category}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      index === activeIndex ? 'w-6 bg-amber-400' : 'w-2 bg-white/40'
                    }`}
                  />
                ))}
              </div>

              {/* Desktop / Tablet numbered slide tabs */}
              <div className="hidden sm:flex items-center gap-2 overflow-x-auto no-scrollbar">
                {HERO_SLIDES.map((slide, index) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActiveIndex(index)}
                    aria-label={`Show ${slide.category}`}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      index === activeIndex
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'bg-white/15 text-slate-200 hover:bg-white/25'
                    }`}
                  >
                    0{index + 1} · {slide.category === 'Dates & Nuts' ? 'Dates & Nuts' : slide.category.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Side Curated Spotlight Stack (4 columns) */}
        <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-col gap-3 sm:gap-5">
          {featuredComboProduct && (
            <div className="flex-1 rounded-2xl bg-[#0a192f] text-white border border-slate-800 p-4 sm:p-5 flex flex-col justify-between relative overflow-hidden">
              <div className="flex items-start justify-between gap-3">
                <div
                  className="space-y-1 cursor-pointer group min-w-0"
                  onClick={() => onOpenProduct?.(featuredComboProduct.slug)}
                >
                  <p className="text-[11px] font-semibold text-amber-400">
                    Signature Combo Offer
                  </p>
                  <h2 className="font-display text-base sm:text-lg font-bold leading-snug text-white group-hover:text-amber-300 transition-colors line-clamp-2">
                    {featuredComboProduct.title}
                  </h2>
                  <p className="text-[11px] sm:text-xs text-slate-300 line-clamp-1 sm:line-clamp-2">
                    {featuredComboProduct.subtitle || featuredComboProduct.titleBn}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenProduct?.(featuredComboProduct.slug)}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-slate-800 shrink-0 border border-slate-700 cursor-pointer"
                >
                  <ProductImage
                    src={featuredComboProduct.image}
                    alt={featuredComboProduct.title}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                </button>
              </div>

              <div className="mt-3.5 sm:mt-5 pt-3 sm:pt-4 border-t border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <span className="font-mono-num text-lg sm:text-xl font-bold text-white tabular-nums">
                    {formatBDT(getEffectivePrice(featuredComboProduct))}
                  </span>
                  {featuredComboProduct.discountPrice && (
                    <span className="ml-2 font-mono-num text-[11px] sm:text-xs text-slate-400 line-through tabular-nums">
                      {formatBDT(featuredComboProduct.price)}
                    </span>
                  )}
                </div>

                {onQuickOrderProduct && (
                  <button
                    type="button"
                    onClick={() => onQuickOrderProduct(featuredComboProduct)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#f85606] hover:bg-[#e04c05] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 active:scale-95"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Order Combo</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Spotlight 2: Dates & Nuts Direct Harvest */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 sm:p-5 flex items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <p className="text-[11px] font-semibold text-emerald-700 truncate">
                খেজুর ও বাদাম · Fresh Stock
              </p>
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 leading-snug">
                Royal Medjool &amp; Madinah Ajwa
              </h3>
              <button
                type="button"
                onClick={() => onSelectCategory('Dates & Nuts')}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 hover:text-emerald-700 transition-colors cursor-pointer pt-0.5"
              >
                <span>Shop Organic Harvest</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-white border border-slate-200 shrink-0">
              <img
                src="/src/assets/images/prod_medjool_dates_1795185377081.jpg"
                alt="Royal Medjool Dates"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
