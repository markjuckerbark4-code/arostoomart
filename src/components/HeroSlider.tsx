import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Zap } from 'lucide-react';
import { HERO_SLIDES } from '../data/initialData';
import { Product, ProductCategory } from '../types';
import { formatBDT, getEffectivePrice } from '../utils/format';

interface HeroSliderProps {
  onSelectCategory: (category: ProductCategory) => void;
  featuredComboProduct?: Product;
  onQuickOrderProduct?: (product: Product) => void;
}

export const HeroSlider: React.FC<HeroSliderProps> = ({
  onSelectCategory,
  featuredComboProduct,
  onQuickOrderProduct,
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
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Main Promotional Slider (8 columns) */}
        <div className="lg:col-span-8 relative overflow-hidden rounded-2xl bg-slate-900 border border-slate-200/80 min-h-[380px] sm:min-h-[450px] flex flex-col justify-between">
          {/* Background Slides */}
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
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-slate-950/65 to-slate-950/15" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-transparent" />
            </div>
          ))}

          {/* Top Controls Row */}
          <div className="relative z-10 flex items-center justify-between px-6 pt-6 sm:px-10 sm:pt-8">
            <span className="text-xs font-semibold tracking-wide text-amber-400">
              {currentSlide.kicker}
              <span aria-hidden="true" className="mx-2 text-slate-500">
                ·
              </span>
              <span className="text-emerald-400">{currentSlide.accentNote}</span>
            </span>

            <div className="hidden sm:flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous slide"
                className="w-9 h-9 rounded-lg bg-slate-950/60 hover:bg-slate-950/90 text-white border border-white/15 flex items-center justify-center transition-colors cursor-pointer backdrop-blur-sm"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next slide"
                className="w-9 h-9 rounded-lg bg-slate-950/60 hover:bg-slate-950/90 text-white border border-white/15 flex items-center justify-center transition-colors cursor-pointer backdrop-blur-sm"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Bottom Editorial Content & Slide Switcher */}
          <div className="relative z-10 px-6 pb-6 pt-12 sm:px-10 sm:pb-8">
            <h1
              className="font-display text-2xl sm:text-4xl lg:text-[2.6rem] font-extrabold text-white leading-[1.12] tracking-tight max-w-xl"
              style={{ textWrap: 'balance' }}
            >
              {currentSlide.title}
            </h1>

            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-lg mt-3 mb-6">
              {currentSlide.subtitle}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => onSelectCategory(currentSlide.category)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-500 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
              >
                <span>{currentSlide.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Slide Tabs */}
              <div className="flex items-center gap-2">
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
        <div className="lg:col-span-4 flex flex-col gap-5">
          {/* Spotlight 1: Featured Combo Deal */}
          {featuredComboProduct && (
            <div className="flex-1 rounded-2xl bg-slate-900 text-white border border-slate-800 p-5 flex flex-col justify-between relative overflow-hidden">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-amber-400">
                    Signature Combo Offer
                  </p>
                  <h2 className="font-display text-lg font-bold leading-snug text-white">
                    {featuredComboProduct.title}
                  </h2>
                  <p className="text-xs text-slate-300 line-clamp-2">
                    {featuredComboProduct.subtitle}
                  </p>
                </div>
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-800 shrink-0 border border-slate-700">
                  <img
                    src={featuredComboProduct.image}
                    alt={featuredComboProduct.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <span className="font-mono-num text-xl font-bold text-white">
                    {formatBDT(getEffectivePrice(featuredComboProduct))}
                  </span>
                  {featuredComboProduct.discountPrice && (
                    <span className="ml-2 font-mono-num text-xs text-slate-400 line-through">
                      {formatBDT(featuredComboProduct.price)}
                    </span>
                  )}
                </div>

                {onQuickOrderProduct && (
                  <button
                    type="button"
                    onClick={() => onQuickOrderProduct(featuredComboProduct)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Order Combo</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Spotlight 2: Dates & Nuts Direct Harvest */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 flex items-center justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-emerald-700">
                খেজুর ও বাদাম · Fresh Stock
              </p>
              <h3 className="font-display text-base font-bold text-slate-900 leading-snug">
                Royal Medjool & Madinah Ajwa
              </h3>
              <button
                type="button"
                onClick={() => onSelectCategory('Dates & Nuts')}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 hover:text-emerald-700 transition-colors cursor-pointer pt-1"
              >
                <span>Shop Organic Harvest</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="w-20 h-20 rounded-xl overflow-hidden bg-white border border-slate-200 shrink-0">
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
