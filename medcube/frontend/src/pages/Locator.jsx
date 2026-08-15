import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../api/client';
import useAuthStore from '../store/authStore';

// Fix Leaflet default icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const pharmacyIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
});

const hospitalIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
});

const SPECIALTIES = ['All Specialties', 'Cardiology', 'Neurology', 'Oncology', 'Orthopedics', 'Pediatrics'];

export default function Locator() {
  const { user } = useAuthStore();
  if (user?.role === 'admin') return <Navigate to="/admin" replace />;
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [storeType, setStoreType] = useState('');  // '' | 'pharmacy' | 'hospital'
  const [specialty, setSpecialty] = useState('All Specialties');
  const [selected, setSelected] = useState(null);

  const fetchStores = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (storeType) params.append('store_type', storeType);
    if (specialty !== 'All Specialties') params.append('specialty', specialty);
    api.get(`/api/stores?${params}`).then((r) => { setStores(r.data); if (r.data.length) setSelected(r.data[0]); }).finally(() => setLoading(false));
  };

  useEffect(() => { fetchStores(); }, [storeType, specialty]);

  const mapCenter = selected ? [selected.lat, selected.lng] : [13.0827, 80.2707];

  return (
    <div className="flex-grow w-full max-w-app mx-auto px-4 md:px-12 py-6 space-y-4">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-on-surface">Healthcare Locator</h1>
        <p className="text-on-surface-variant mt-1">Find nearby MedCube pharmacies and partner hospitals on the map.</p>
      </div>

      {/* Main Layout */}
      <div className="flex flex-col md:flex-row gap-5 h-[calc(100vh-280px)] min-h-[500px]">
        {/* Left Sidebar */}
        <aside className="w-full md:w-80 flex-shrink-0 flex flex-col gap-4 overflow-hidden">
          {/* Filters */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 shadow-level-1 flex flex-col gap-3">
            <h3 className="font-bold text-on-surface">Filters</h3>
            <div>
              <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-1 block">Location Type</label>
              <div className="flex gap-2">
                {[{ value: '', label: 'All' }, { value: 'pharmacy', label: 'Pharmacy' }, { value: 'hospital', label: 'Hospital' }].map((opt) => (
                  <button key={opt.value} onClick={() => setStoreType(opt.value)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-colors ${storeType === opt.value ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface-variant hover:text-primary'}`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-1 block">Hospital Specialty</label>
              <select value={specialty} onChange={(e) => setSpecialty(e.target.value)}
                className="w-full rounded border border-outline-variant bg-surface p-2 text-sm outline-none focus:border-primary">
                {SPECIALTIES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>

          {/* Store List */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-level-1 flex-grow overflow-y-auto">
            <div className="p-4 border-b border-outline-variant/50 flex justify-between items-center">
              <span className="font-bold text-on-surface text-sm">{stores.length} locations found</span>
              {loading && <span className="material-symbols-outlined animate-spin text-primary text-lg">progress_activity</span>}
            </div>
            <div className="divide-y divide-outline-variant/30 overflow-y-auto max-h-[350px]">
              {stores.map((store) => (
                <div
                  key={store.id}
                  onClick={() => setSelected(store)}
                  className={`p-4 cursor-pointer transition-colors hover:bg-surface-container-low ${selected?.id === store.id ? 'bg-surface-container-low border-l-4 border-primary' : ''}`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <h4 className="text-sm font-bold text-on-surface line-clamp-1">{store.name}</h4>
                    <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ml-2 shrink-0 ${store.store_type === 'hospital' ? 'bg-error-container text-on-error-container' : 'bg-surface-container-high text-primary'}`}>
                      {store.store_type === 'hospital' ? 'Hospital' : 'Pharmacy'}
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant line-clamp-2">{store.address}</p>
                  <p className="text-xs text-on-surface-variant">{store.city}</p>
                  {store.specialty && <p className="text-xs text-secondary mt-1 font-semibold">{store.specialty}</p>}
                  <div className="flex gap-3 mt-2 text-xs text-on-surface-variant">
                    {store.opens_at && (
                      <span className="flex items-center gap-0.5">
                        <span className="material-symbols-outlined text-sm">schedule</span>
                        {store.opens_at}–{store.closes_at}
                      </span>
                    )}
                    {store.phone && (
                      <span className="flex items-center gap-0.5">
                        <span className="material-symbols-outlined text-sm">call</span>
                        {store.phone}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Map */}
        <div className="flex-grow rounded-xl overflow-hidden shadow-level-2 border border-outline-variant min-h-[350px]">
          <MapContainer center={mapCenter} zoom={12} className="h-full w-full">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {stores.map((store) => (
              <Marker
                key={store.id}
                position={[store.lat, store.lng]}
                icon={store.store_type === 'hospital' ? hospitalIcon : pharmacyIcon}
                eventHandlers={{ click: () => setSelected(store) }}
              >
                <Popup>
                  <div className="font-sans">
                    <strong className="block text-sm">{store.name}</strong>
                    <span className="text-xs text-gray-600 block">{store.address}</span>
                    {store.phone && <span className="text-xs text-gray-600 block">📞 {store.phone}</span>}
                    {store.opens_at && <span className="text-xs text-gray-600 block">⏰ {store.opens_at}–{store.closes_at}</span>}
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </div>
    </div>
  );
}
