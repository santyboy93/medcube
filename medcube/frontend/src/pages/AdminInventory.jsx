import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/client';

const INV_FILTERS = [
  { value: 'all', label: 'All Products' },
  { value: 'low_stock', label: 'Low Stock' },
  { value: 'out_of_stock', label: 'Out of Stock' },
];
const INV_SORTS = [
  { value: 'name_asc', label: 'Name (A–Z)' },
  { value: 'name_desc', label: 'Name (Z–A)' },
  { value: 'price_asc', label: 'Price (Low → High)' },
  { value: 'price_desc', label: 'Price (High → Low)' },
  { value: 'stock_asc', label: 'Stock (Low → High)' },
  { value: 'stock_desc', label: 'Stock (High → Low)' },
];

export default function AdminInventory() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState(searchParams.get('filter') || 'all');
  const [sort, setSort] = useState(searchParams.get('sort') || 'name_asc');

  useEffect(() => {
    setLoading(true);
    api.get('/api/medicines?limit=2000')
      .then((m) => setMedicines(m.data))
      .catch(() => setMedicines([]))
      .finally(() => setLoading(false));
  }, []);

  const onFilter = (v) => {
    setFilter(v);
    const sp = new URLSearchParams(searchParams);
    if (v === 'all') sp.delete('filter'); else sp.set('filter', v);
    setSearchParams(sp, { replace: true });
  };
  const onSort = (v) => {
    setSort(v);
    const sp = new URLSearchParams(searchParams);
    sp.set('sort', v);
    setSearchParams(sp, { replace: true });
  };

  const visible = medicines
    .filter((m) => {
      if (filter === 'out_of_stock') return m.stock_qty <= 0;
      if (filter === 'low_stock') return m.stock_qty > 0 && m.stock_qty <= 10;
      return true;
    })
    .sort((a, b) => {
      if (sort === 'name_asc') return a.name.localeCompare(b.name);
      if (sort === 'name_desc') return b.name.localeCompare(a.name);
      if (sort === 'price_asc') return a.base_price - b.base_price;
      if (sort === 'price_desc') return b.base_price - a.base_price;
      if (sort === 'stock_asc') return a.stock_qty - b.stock_qty;
      if (sort === 'stock_desc') return b.stock_qty - a.stock_qty;
      return 0;
    });

  const counts = {
    all: medicines.length,
    out_of_stock: medicines.filter((m) => m.stock_qty <= 0).length,
    low_stock: medicines.filter((m) => m.stock_qty > 0 && m.stock_qty <= 10).length,
  };

  if (loading) return (
    <div className="flex-grow flex items-center justify-center">
      <span className="material-symbols-outlined animate-spin text-primary text-4xl">progress_activity</span>
    </div>
  );

  return (
    <div className="flex-grow w-full max-w-app mx-auto px-4 md:px-12 py-6 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-on-surface">Inventory</h1>
          <p className="text-on-surface-variant mt-1">Products currently in stock. Manage offers from the Offers tab.</p>
        </div>
        <button
          onClick={() => navigate('/admin/products')}
          className="bg-primary text-on-primary px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors flex items-center gap-2 shadow-level-1"
        >
          <span className="material-symbols-outlined text-base">add_box</span>
          Add Product
        </button>
      </header>

      {/* Filters + Sort */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-2">
          {INV_FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => onFilter(f.value)}
              className={`px-3 py-2 rounded-lg text-sm font-semibold border transition-colors ${
                filter === f.value
                  ? 'border-primary bg-surface-container text-primary'
                  : 'border-outline-variant text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              {f.label}
              {f.value !== 'all' && <span className="ml-1.5 text-xs opacity-70">{counts[f.value]}</span>}
            </button>
          ))}
        </div>
        <select value={sort} onChange={(e) => onSort(e.target.value)} className="bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-sm text-on-surface focus:border-primary outline-none">
          {INV_SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <span className="text-sm text-on-surface-variant">{visible.length} product(s)</span>
      </div>

      {/* Products */}
      <section className="bg-surface-container-lowest rounded-xl shadow-level-1 border border-outline-variant/30 p-5">
        <h2 className="text-lg font-bold text-on-surface mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">inventory_2</span>
          Products
        </h2>
        {visible.length === 0 ? (
          <p className="text-sm text-on-surface-variant">No products match this filter. Add stock or new products.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-on-surface-variant border-b border-outline-variant">
                  <th className="py-2 pr-4 font-semibold">Name</th>
                  <th className="py-2 pr-4 font-semibold">Category</th>
                  <th className="py-2 pr-4 font-semibold">Price</th>
                  <th className="py-2 pr-4 font-semibold">Stock</th>
                  <th className="py-2 font-semibold">Rx</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((m) => (
                  <tr key={m.id} className="border-b border-outline-variant/20">
                    <td className="py-2 pr-4 font-medium text-on-surface">{m.name}</td>
                    <td className="py-2 pr-4 text-on-surface-variant">{m.category}</td>
                    <td className="py-2 pr-4 text-on-surface-variant">₹{m.base_price?.toFixed(2)}</td>
                    <td className="py-2 pr-4">
                      <span className={m.stock_qty > 0 ? (m.stock_qty <= 10 ? 'text-warning font-semibold' : 'text-on-surface') : 'text-error font-semibold'}>{m.stock_qty}</span>
                    </td>
                    <td className="py-2">{m.requires_prescription ? <span className="material-symbols-outlined text-sm text-primary">description</span> : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
