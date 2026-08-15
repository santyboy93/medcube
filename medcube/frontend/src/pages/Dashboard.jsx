import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import useAuthStore from '../store/authStore';

const CATEGORY_ICONS = {
  'Antibiotic': 'vaccines',
  'Cardiac Health': 'favorite',
  'Diabetes': 'monitor_heart',
  'Daily Essentials': 'shopping_bag',
  'Allergy': 'sick',
  'Gastric': 'local_drink',
  'Respiratory': 'air',
  'Derma': 'spa',
  'Vitamins': 'eco',
  'Pain Relief': 'healing',
};
const CATEGORY_COLORS = [
  'bg-blue-50 text-blue-600', 'bg-green-50 text-green-600', 'bg-purple-50 text-purple-600',
  'bg-pink-50 text-pink-600', 'bg-orange-50 text-orange-600', 'bg-indigo-50 text-indigo-600',
  'bg-red-50 text-red-600', 'bg-teal-50 text-teal-600', 'bg-amber-50 text-amber-600', 'bg-rose-50 text-rose-600',
];
const FALLBACK_CATEGORIES = ['Antibiotic', 'Cardiac Health', 'Diabetes', 'Daily Essentials', 'Allergy', 'Gastric', 'Respiratory', 'Derma', 'Vitamins', 'Pain Relief'];

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [blogs, setBlogs] = useState([]);
  const [allBlogs, setAllBlogs] = useState([]);
  const [showAllBlogs, setShowAllBlogs] = useState(false);
  const [offers, setOffers] = useState([]);
  const [offerIdx, setOfferIdx] = useState(0);
  const [search, setSearch] = useState('');
  const [cats, setCats] = useState(FALLBACK_CATEGORIES);

  useEffect(() => {
    api.get('/api/blogs?limit=4').then((r) => setBlogs(r.data)).catch(() => {});
    api.get('/api/blogs?limit=50').then((r) => setAllBlogs(r.data)).catch(() => {});
    api.get('/api/offers?limit=5').then((r) => setOffers(r.data)).catch(() => {});
    api.get('/api/medicines/categories/list').then((r) => {
      if (Array.isArray(r.data) && r.data.length) setCats(r.data);
    }).catch(() => {});
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (search.trim()) navigate(`/orders?search=${encodeURIComponent(search)}`);
  };

  const currentOffer = offers[offerIdx];

  return (
    <div className="flex-grow w-full max-w-app mx-auto px-4 md:px-12 py-6 space-y-8">
      {/* Greeting */}
      {user && (
        <div className="text-on-surface-variant text-sm">
          Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'},{' '}
          <span className="text-primary font-semibold">{user.first_name}</span> 👋
        </div>
      )}

      {/* Mobile Search */}
      <form onSubmit={handleSearch} className="md:hidden flex items-center bg-surface-container rounded-full px-4 py-2.5 border border-outline-variant focus-within:border-primary focus-within:ring-1 focus-within:ring-primary transition-all">
        <span className="material-symbols-outlined text-on-surface-variant mr-2">search</span>
        <input
          className="bg-transparent border-none focus:outline-none text-sm text-on-surface placeholder:text-outline w-full"
          placeholder="Search medicines, doctors..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </form>

      {/* Hero Bento: Quick Actions */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* New Order */}
        <div
          onClick={() => navigate('/orders')}
          className="bg-primary text-on-primary rounded-xl p-6 flex flex-col justify-between shadow-sm hover:shadow-level-2 transition-all cursor-pointer relative overflow-hidden group min-h-[160px]"
        >
          <div className="absolute -right-4 -top-4 opacity-10 group-hover:scale-110 transition-transform duration-500">
            <span className="material-symbols-outlined" style={{ fontSize: '96px' }}>add_shopping_cart</span>
          </div>
          <div>
            <span className="material-symbols-outlined icon-filled text-4xl mb-2">add_circle</span>
            <h2 className="text-xl font-bold">New Order</h2>
            <p className="text-sm opacity-90 mt-1">Start a new medicine order or lab test.</p>
          </div>
          <div className="mt-4 flex justify-end">
            <span className="material-symbols-outlined">arrow_forward</span>
          </div>
        </div>

        {/* Track Order */}
        <div
          onClick={() => navigate('/order-history')}
          className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex flex-col justify-between shadow-sm hover:shadow-level-2 transition-all cursor-pointer relative overflow-hidden group min-h-[160px]"
        >
          <div className="absolute -right-4 -top-4 opacity-5 text-primary group-hover:scale-110 transition-transform duration-500">
            <span className="material-symbols-outlined" style={{ fontSize: '96px' }}>local_shipping</span>
          </div>
          <div>
            <span className="material-symbols-outlined text-4xl mb-2 text-primary">local_shipping</span>
            <h2 className="text-xl font-bold text-on-surface">Track Order</h2>
            <p className="text-sm text-on-surface-variant mt-1">View status of active deliveries.</p>
          </div>
          <div className="mt-4 flex justify-end text-primary">
            <span className="material-symbols-outlined">arrow_forward</span>
          </div>
        </div>

        {/* Upload Prescription */}
        <div
          onClick={() => navigate('/prescriptions')}
          className="bg-surface-container-high rounded-xl p-6 flex flex-col justify-between shadow-sm hover:shadow-level-2 transition-all cursor-pointer relative overflow-hidden group min-h-[160px]"
        >
          <div className="absolute -right-4 -top-4 opacity-10 text-primary group-hover:scale-110 transition-transform duration-500">
            <span className="material-symbols-outlined" style={{ fontSize: '96px' }}>upload_file</span>
          </div>
          <div>
            <span className="material-symbols-outlined icon-filled text-4xl mb-2 text-primary">upload_file</span>
            <h2 className="text-xl font-bold text-on-surface">Upload Prescription</h2>
            <p className="text-sm text-on-surface-variant mt-1">Quick order from your doctor's note.</p>
          </div>
          <div className="mt-4 flex justify-end text-primary">
            <span className="material-symbols-outlined">arrow_forward</span>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section>
        <div className="flex justify-between items-end mb-4">
          <div>
            <h3 className="text-2xl font-bold text-on-surface">Shop By Category</h3>
            <p className="text-on-surface-variant text-base">Find essentials tailored for you.</p>
          </div>
          <button onClick={() => navigate('/orders')} className="text-primary text-sm font-semibold hover:underline flex items-center">
            View All <span className="material-symbols-outlined text-sm ml-1">chevron_right</span>
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {cats.map((cat, i) => (
            <div
              key={cat}
              onClick={() => navigate(`/orders?category=${encodeURIComponent(cat)}`)}
              className="bg-surface-container-lowest border border-outline-variant rounded-lg p-4 flex flex-col items-center justify-center text-center cursor-pointer hover:border-primary hover:bg-surface-container-low transition-colors shadow-sm active:scale-95 duration-200"
            >
              <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-2 ${CATEGORY_COLORS[i % CATEGORY_COLORS.length]}`}>
                <span className="material-symbols-outlined">{CATEGORY_ICONS[cat] || 'category'}</span>
              </div>
              <span className="text-xs font-semibold text-on-surface">{cat}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom: Blogs + Offers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Blogs */}
        <section className="lg:col-span-2">
          <div className="flex justify-between items-end mb-4">
            <h3 className="text-2xl font-bold text-on-surface">Latest Medical Insights</h3>
            <button onClick={() => setShowAllBlogs(!showAllBlogs)} className="text-primary text-sm font-semibold hover:underline flex items-center">
              {showAllBlogs ? 'Show Less' : 'Read All'} <span className="material-symbols-outlined text-sm ml-1">{showAllBlogs ? 'expand_less' : 'chevron_right'}</span>
            </button>
          </div>
          <div className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${showAllBlogs ? '' : ''}`}>
            {(showAllBlogs ? allBlogs : blogs).length === 0
              ? [1, 2].map((i) => (
                  <div key={i} className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden animate-pulse">
                    <div className="h-40 bg-surface-container" />
                    <div className="p-4 space-y-2">
                      <div className="h-3 bg-surface-container rounded w-1/3" />
                      <div className="h-4 bg-surface-container rounded w-3/4" />
                      <div className="h-3 bg-surface-container rounded" />
                    </div>
                  </div>
                ))
              : (showAllBlogs ? allBlogs : blogs.slice(0, 2)).map((blog) => (
                  <article key={blog.id} className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-sm hover:shadow-level-2 transition-shadow group flex flex-col cursor-pointer" onClick={() => navigate(`/blog/${blog.id}`)}>
                     <div className="h-40 bg-surface-variant relative overflow-hidden">
                       {blog.image_url && (
                         <img src={blog.image_url} alt={blog.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                       )}
                     </div>
                    <div className="p-4 flex-grow flex flex-col">
                      <span className="bg-surface-container-high text-primary text-xs font-semibold px-2 py-1 rounded-full w-fit mb-2">{blog.category}</span>
                      <h4 className="text-lg font-bold text-on-surface mb-1 group-hover:text-primary transition-colors line-clamp-2">{blog.title}</h4>
                      <p className="text-sm text-on-surface-variant line-clamp-2 mb-3 flex-grow">{blog.excerpt}</p>
                      <span className="text-xs text-outline flex items-center">
                        <span className="material-symbols-outlined text-sm mr-1">schedule</span>
                        {blog.read_time_mins} min read
                      </span>
                    </div>
                  </article>
                ))}
          </div>
        </section>

        {/* Offer Carousel */}
        <aside>
          <div className="flex justify-between items-end mb-4">
            <h3 className="text-2xl font-bold text-on-surface">Latest Offers</h3>
            <div className="flex gap-1">
              <button onClick={() => setOfferIdx((i) => Math.max(0, i - 1))} className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface hover:bg-primary hover:text-on-primary transition-colors">
                <span className="material-symbols-outlined text-sm">chevron_left</span>
              </button>
              <button onClick={() => setOfferIdx((i) => Math.min(offers.length - 1, i + 1))} className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface hover:bg-primary hover:text-on-primary transition-colors">
                <span className="material-symbols-outlined text-sm">chevron_right</span>
              </button>
            </div>
          </div>
          {currentOffer ? (
            <div className="bg-tertiary-container text-on-tertiary-container rounded-xl p-6 flex flex-col justify-between h-[340px] relative overflow-hidden shadow-sm">
              <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-tertiary rounded-full opacity-20 blur-2xl" />
              <div className="absolute -left-10 -top-10 w-32 h-32 bg-white rounded-full opacity-10 blur-xl" />
              <div className="relative z-10">
                <span className="bg-white text-tertiary text-xs px-3 py-1 rounded-full uppercase tracking-wider font-bold mb-4 inline-block">
                  {currentOffer.offer_type === 'bogo' ? 'Buy 1 Get 1' : 'Limited Time'}
                </span>
                <h4 className="text-3xl font-bold mt-4 mb-1">
                  {currentOffer.discount_pct ? `Flat ${currentOffer.discount_pct}% Off` : currentOffer.title}
                </h4>
                <p className="text-lg opacity-90">{currentOffer.product_name}</p>
              </div>
              <div className="relative z-10 mt-auto pt-4">
                {currentOffer.coupon_code && (
                  <p className="text-xs opacity-80 mb-2">Use code: <strong className="text-white">{currentOffer.coupon_code}</strong></p>
                )}
                <button onClick={() => navigate('/offers')} className="w-full bg-white text-tertiary text-sm font-semibold py-3 rounded-lg hover:bg-opacity-90 transition-opacity">
                  Claim Offer
                </button>
              </div>
            </div>
          ) : (
            <div className="h-[340px] bg-surface-container rounded-xl animate-pulse" />
          )}
        </aside>
      </div>
    </div>
  );
}
