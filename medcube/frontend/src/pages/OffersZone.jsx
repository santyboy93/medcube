import { useEffect, useState } from 'react';
import api from '../api/client';
import useCartStore from '../store/cartStore';

const OFFER_CATEGORIES = ['All Offers', 'Baby Care', 'Cardiac Care', 'Dental Care', 'Daily Essentials'];

const DEFAULT_PRODUCT_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='400'><rect width='400' height='400' fill='#e8eefc'/><g fill='#00386b' opacity='0.85'><rect x='170' y='120' width='60' height='150' rx='30'/><circle cx='200' cy='250' r='40' fill='#00b4a6'/></g><text x='50%' y='330' font-size='34' text-anchor='middle' fill='#00386b' font-family='sans-serif' font-weight='700'>MedCube</text></svg>`
  );
const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'discount_desc', label: 'Discount: High to Low' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
];

function OfferCard({ offer, addedKeys, onAdd }) {
  return (
    <article className="bg-surface rounded-xl shadow-level-1 overflow-hidden flex flex-col border border-outline-variant/30 hover:shadow-level-2 transition-shadow duration-300 relative group">
      {/* Badge */}
      <div className="absolute top-2 left-2 z-10 bg-error text-on-error text-xs font-bold px-2 py-1 rounded-full shadow-sm">
        {offer.offer_type === 'bogo' ? 'BOGO' : offer.offer_type === 'bundle' ? 'BUNDLE' : `${offer.discount_pct}% OFF`}
      </div>
      {/* Image */}
      <div className="h-48 w-full bg-surface-container-low relative overflow-hidden flex items-center justify-center p-4">
        <img
          src={offer.image_url || DEFAULT_PRODUCT_IMAGE}
          alt={offer.product_name}
          onError={(e) => { if (e.target.src !== DEFAULT_PRODUCT_IMAGE) e.target.src = DEFAULT_PRODUCT_IMAGE; }}
          className="object-contain h-full w-full mix-blend-multiply group-hover:scale-105 transition-transform duration-500"
        />
      </div>
      <div className="p-4 flex flex-col flex-grow">
        <div className="flex justify-between items-start mb-1">
          <span className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide">{offer.category}</span>
          {offer.in_stock && (
            <span className="flex items-center text-secondary text-xs font-semibold">
              <span className="material-symbols-outlined icon-filled text-sm mr-1">check_circle</span>
              In Stock
            </span>
          )}
        </div>
        <h3 className="text-lg font-bold text-on-surface mb-1 leading-tight line-clamp-2">{offer.product_name}</h3>
        <p className="text-sm text-on-surface-variant mb-2">{offer.product_subtitle}</p>
        {offer.quantity != null && (
          <p className="text-xs text-on-surface-variant mb-2">Available quantity: <span className="font-semibold text-on-surface">{offer.quantity}</span></p>
        )}
        <div className="mt-auto flex items-end justify-between pt-3 border-t border-outline-variant/30">
          <div>
            {offer.original_price && (
              <span className="text-sm text-outline line-through mr-1">₹{offer.original_price.toFixed(2)}</span>
            )}
            <span className="text-xl font-bold text-primary">₹{offer.sale_price?.toFixed(2) ?? '–'}</span>
          </div>
          <button
            onClick={() => onAdd(offer)}
            className={`rounded-lg p-2 transition-all flex items-center justify-center shadow-sm active:scale-95 ${addedKeys[offer.id] ? 'bg-secondary text-on-secondary' : 'bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container'}`}
          >
            <span className="material-symbols-outlined">{addedKeys[offer.id] ? 'check' : 'shopping_cart'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}

export default function OffersZone() {
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [sort, setSort] = useState('relevance');
  const [addedKeys, setAddedKeys] = useState({});
  const addItem = useCartStore((s) => s.addItem);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ sort });
    selectedCategories.forEach((cat) => params.append('category', cat));
    api.get(`/api/offers?${params}`).then((r) => setOffers(r.data)).finally(() => setLoading(false));
  }, [selectedCategories, sort]);

  const toggleCategory = (cat) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const clearFilters = () => {
    setSelectedCategories([]);
    setSort('relevance');
  };

  // Group offers by category (only when no categories selected)
  const grouped = selectedCategories.length === 0
    ? offers.reduce((acc, o) => {
        const key = o.category || 'Other';
        acc[key] = acc[key] || [];
        acc[key].push(o);
        return acc;
      }, {})
    : null;

  const handleAddToCart = (offer) => {
    const fakeProduct = {
      id: offer.id,
      name: offer.product_name,
      category: offer.category,
      base_price: offer.sale_price ?? offer.original_price ?? 0,
    };
    addItem(fakeProduct, null, 1, { isOffer: true });
    setAddedKeys((prev) => ({ ...prev, [offer.id]: true }));
    setTimeout(() => setAddedKeys((prev) => ({ ...prev, [offer.id]: false })), 2000);
  };

  return (
    <div className="flex-grow w-full max-w-app mx-auto px-4 md:px-12 py-6 space-y-6">
      {/* Header */}
      <header>
        <h1 className="text-3xl font-bold text-on-surface">Offers Zone</h1>
        <p className="text-on-surface-variant text-lg mt-1">Discover exclusive discounts and curated deals on premium healthcare products.</p>
      </header>

      {/* Promo Banners */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Large Banner */}
        <div className="md:col-span-2 rounded-xl overflow-hidden relative shadow-level-1 group cursor-pointer min-h-[220px] bg-inverse-surface">
          <div className="absolute inset-0 bg-gradient-to-r from-inverse-surface/95 to-inverse-surface/30 z-10" />
          <div className="absolute inset-0 bg-cover bg-center opacity-60 group-hover:scale-105 transition-transform duration-700" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=800')" }} />
          <div className="relative z-20 p-6 md:p-8 flex flex-col justify-center h-full max-w-sm">
            <span className="inline-block bg-error text-on-error text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide mb-3">Limited Time</span>
            <h2 className="text-3xl font-bold text-white mb-2">Flat 20% Off on Cardiac Care</h2>
            <p className="text-sm text-surface-variant mb-5">Premium monitors, supplements, and essential care items for heart health.</p>
            <button onClick={() => { setSelectedCategories(['Cardiac Care']); }} className="bg-primary text-on-primary font-semibold text-sm py-2.5 px-5 rounded-lg w-max hover:bg-primary-container hover:text-on-primary-container transition-colors shadow-sm">
              Shop Cardiac Deals
            </button>
          </div>
        </div>

        {/* Small Banner */}
        <div className="rounded-xl overflow-hidden relative shadow-level-1 group cursor-pointer bg-secondary flex flex-col justify-end min-h-[220px]">
          <div className="absolute inset-0 bg-cover bg-center opacity-50 group-hover:scale-105 transition-transform duration-700" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1555252333-9f8e92e65df9?w=600')" }} />
          <div className="absolute inset-0 bg-gradient-to-t from-secondary via-secondary/60 to-transparent" />
          <div className="relative z-10 p-5">
            <span className="bg-secondary-container text-on-secondary-container text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide inline-block mb-2">Buy 1 Get 1</span>
            <h3 className="text-2xl font-bold text-white mb-3">Baby Care Essentials</h3>
            <button onClick={() => setSelectedCategories(['Baby Care'])} className="text-white text-sm font-semibold flex items-center gap-1 hover:underline">
              Explore <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="flex flex-col md:flex-row gap-6 items-start">
        {/* Sidebar Filters */}
        <aside className="w-full md:w-56 flex-shrink-0 bg-surface rounded-xl shadow-level-1 p-4 border border-outline-variant/30 md:sticky md:top-24">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-on-surface">Filters</h3>
            <button onClick={clearFilters} className="text-xs text-primary hover:underline font-semibold">Clear All</button>
          </div>
          <div className="mb-4 pb-4 border-b border-outline-variant/50">
            <h4 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">Category</h4>
            <ul className="space-y-1.5">
              {OFFER_CATEGORIES.map((cat) => (
                <li key={cat}>
                  <label className="flex items-center gap-2 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={selectedCategories.includes(cat)}
                      onChange={() => toggleCategory(cat)}
                      className="rounded border-outline-variant text-primary focus:ring-primary w-4 h-4 cursor-pointer"
                    />
                    <span className={`text-sm transition-colors group-hover:text-primary ${selectedCategories.includes(cat) ? 'text-primary font-semibold' : 'text-on-surface'}`}>{cat}</span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">Sort By</h4>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2 text-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none cursor-pointer">
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </aside>

        {/* Offers Grid */}
        <div className="flex-grow w-full">
          <div className="flex justify-between items-center mb-4">
            <span className="text-sm text-on-surface-variant">Showing {offers.length} offers</span>
          </div>
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4].map((i) => <div key={i} className="bg-surface-container-lowest rounded-xl h-72 animate-pulse border border-outline-variant" />)}
            </div>
          ) : offers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant">
              <span className="material-symbols-outlined text-5xl mb-3">sell</span>
              <p className="font-semibold">No offers available</p>
            </div>
          ) : selectedCategories.length === 0 ? (
            /* Grouped by category */
            Object.entries(grouped).map(([cat, catOffers]) => (
              <section key={cat} className="space-y-4">
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-bold text-on-surface">{cat}</h2>
                  <span className="text-sm text-on-surface-variant bg-surface-container-high px-2 py-0.5 rounded-full">{catOffers.length}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {catOffers.map((offer) => <OfferCard key={offer.id} offer={offer} addedKeys={addedKeys} onAdd={handleAddToCart} />)}
                </div>
              </section>
            ))
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {offers.map((offer) => (
                <OfferCard key={offer.id} offer={offer} addedKeys={addedKeys} onAdd={handleAddToCart} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
