import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { PRESET_IMAGE_OPTIONS } from '../../data/initialData';
import { Category, Product, ProductBadge } from '../../types';
import { isSafeUrl } from '../../utils/security';

interface ProductEditorModalProps {
  isOpen: boolean;
  editingProduct: Product | null;
  categories: Category[];
  onClose: () => void;
  onSave: (
    data: Omit<Product, 'id' | 'createdAt' | 'slug'> & { id?: string; slug?: string }
  ) => Promise<void>;
}

const ALL_BADGES: ProductBadge[] = [
  'Flash Sale',
  'Mall Verified',
  'Free Delivery',
  'Best Selling',
  'New Arrival',
  'Offer',
];

export const ProductEditorModal: React.FC<ProductEditorModalProps> = ({
  isOpen,
  editingProduct,
  categories,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [brand, setBrand] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState(categories[0]?.name || 'Winter Fashion');
  const [price, setPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');
  const [unit, setUnit] = useState('1 Piece');
  const [stock, setStock] = useState('20');
  const [lowStockThreshold, setLowStockThreshold] = useState('8');
  const [imagesText, setImagesText] = useState(PRESET_IMAGE_OPTIONS[0].url);
  const [variantsText, setVariantsText] = useState('');
  const [origin, setOrigin] = useState('');
  const [storageInfo, setStorageInfo] = useState('');
  const [description, setDescription] = useState('');
  const [badges, setBadges] = useState<ProductBadge[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingProduct) {
      setTitle(editingProduct.title);
      setTitleBn(editingProduct.titleBn || '');
      setBrand(editingProduct.brand || '');
      setSku(editingProduct.sku || '');
      setCategory(editingProduct.category);
      setPrice(String(editingProduct.price));
      setDiscountPrice(editingProduct.discountPrice ? String(editingProduct.discountPrice) : '');
      setUnit(editingProduct.unit || '1 Piece');
      setStock(String(editingProduct.stock));
      setLowStockThreshold(String(editingProduct.lowStockThreshold ?? 8));
      setImagesText(
        (editingProduct.images && editingProduct.images.length > 0
          ? editingProduct.images
          : [editingProduct.image]
        ).join('\n')
      );
      setVariantsText((editingProduct.variants || []).join(', '));
      setOrigin(editingProduct.origin || '');
      setStorageInfo(editingProduct.storageInfo || '');
      setDescription(editingProduct.description);
      setBadges(editingProduct.badges || []);
    } else {
      setTitle('');
      setTitleBn('');
      setBrand('Arostoo Mart');
      setSku(`ARM-${Math.floor(100 + Math.random() * 899)}`);
      setCategory(categories[0]?.name || 'Winter Fashion');
      setPrice('');
      setDiscountPrice('');
      setUnit('1 Piece');
      setStock('25');
      setLowStockThreshold('8');
      setImagesText(PRESET_IMAGE_OPTIONS[0].url);
      setVariantsText('');
      setOrigin('');
      setStorageInfo('');
      setDescription('');
      setBadges(['New Arrival']);
    }
  }, [isOpen, editingProduct, categories]);

  if (!isOpen) return null;

  const toggleBadge = (badge: ProductBadge) => {
    setBadges((prev) =>
      prev.includes(badge) ? prev.filter((b) => b !== badge) : [...prev, badge]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const numPrice = Number(price);
    const numDiscount = discountPrice ? Number(discountPrice) : undefined;
    const numStock = Number(stock);
    const numThreshold = Number(lowStockThreshold);

    const parsedImages = imagesText
      .split(/\n|,/)
      .map((u) => u.trim())
      .filter((u) => isSafeUrl(u));

    if (title.trim().length < 2) {
      setError('Please enter a product title.');
      return;
    }
    if (!numPrice || numPrice <= 0) {
      setError('Please enter a valid regular price.');
      return;
    }
    if (parsedImages.length === 0) {
      setError('Provide at least one valid image URL (https:// or /src/...).');
      return;
    }
    if (description.trim().length < 5) {
      setError('Please enter a product description.');
      return;
    }

    const parsedVariants = variantsText
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      await onSave({
        id: editingProduct?.id,
        slug: editingProduct?.slug,
        sku: sku.trim() || `ARM-${Date.now().toString().slice(-4)}`,
        title: title.trim(),
        titleBn: titleBn.trim() || title.trim(),
        brand: brand.trim() || 'Arostoo Mart',
        category,
        price: numPrice,
        discountPrice: numDiscount && numDiscount > 0 && numDiscount < numPrice ? numDiscount : undefined,
        unit: unit.trim() || '1 Piece',
        image: parsedImages[0],
        images: parsedImages,
        variants: parsedVariants,
        subtitle: editingProduct?.subtitle || `${brand.trim() || category} · ${unit.trim() || 'In Stock'}`,
        description: description.trim(),
        origin: origin.trim(),
        storageInfo: storageInfo.trim(),
        specs: editingProduct?.specs || [],
        tags: editingProduct?.tags || [category.toLowerCase()],
        rating: editingProduct?.rating ?? 4.8,
        reviewCount: editingProduct?.reviewCount ?? 0,
        stock: Number.isNaN(numStock) ? 0 : Math.max(0, numStock),
        lowStockThreshold: Number.isNaN(numThreshold) ? 8 : Math.max(1, numThreshold),
        badges,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={editingProduct ? 'Edit Product' : 'Add New Product'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <h2 className="font-display text-base font-bold">
            {editingProduct ? 'Edit Product' : 'Add New Product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Product Title (English)*
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Royal Medjool Dates"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#f85606] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Bangla Name (বাংলা নাম)
              </label>
              <input
                type="text"
                value={titleBn}
                onChange={(e) => setTitleBn(e.target.value)}
                placeholder="যেমন: রয়্যাল মেদজুল খেজুর"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#f85606] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category*</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#f85606] focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Brand</label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Arostoo Atelier"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#f85606] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">SKU</label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="ARM-101"
                className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#f85606] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Regular Price (৳)*
              </label>
              <input
                type="number"
                min={1}
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#f85606] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sale Price (৳)
              </label>
              <input
                type="number"
                min={0}
                value={discountPrice}
                onChange={(e) => setDiscountPrice(e.target.value)}
                placeholder="Optional"
                className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#f85606] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Stock Qty*</label>
              <input
                type="number"
                min={0}
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#f85606] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Low Stock Alert
              </label>
              <input
                type="number"
                min={1}
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#f85606] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Unit</label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="1 kg Box / 1 Piece"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#f85606] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Variants (comma separated)
              </label>
              <input
                type="text"
                value={variantsText}
                onChange={(e) => setVariantsText(e.target.value)}
                placeholder="M, L, XL  or  500g, 1kg"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#f85606] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Image URLs (one per line for gallery)*
            </label>
            <textarea
              rows={2}
              required
              value={imagesText}
              onChange={(e) => setImagesText(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#f85606] focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {PRESET_IMAGE_OPTIONS.slice(0, 6).map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    setImagesText((prev) =>
                      prev.includes(preset.url) ? prev : `${prev.trim()}\n${preset.url}`.trim()
                    )
                  }
                  className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Quick Merchandising Badges
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_BADGES.map((badge) => {
                const active = badges.includes(badge);
                return (
                  <button
                    key={badge}
                    type="button"
                    onClick={() => toggleBadge(badge)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#f85606] text-white border-[#f85606]'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {badge}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description*</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#f85606] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Origin / Brand Guarantee
              </label>
              <input
                type="text"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="Saudi Arabia / Official Warranty"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#f85606] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Storage / Care Instructions
              </label>
              <input
                type="text"
                value={storageInfo}
                onChange={(e) => setStorageInfo(e.target.value)}
                placeholder="Store in cool, dry place..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#f85606] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
            >
              {saving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Publish Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
