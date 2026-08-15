import { Link, NavLink, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import useCartStore from '../store/cartStore';
import useWishlistStore from '../store/wishlistStore';
import NotificationBell from './NotificationBell';
import MedCubeLogo from './MedCubeLogo';
import { useState, useEffect } from 'react';

export default function Navbar() {
  const { user, logout } = useAuthStore();
  const cartItems = useCartStore((s) => s.items);
  const loadCart = useCartStore((s) => s.loadCart);
  const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const wishlistCount = useWishlistStore((s) => s.items.length);
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Load cart from server (logged in) or localStorage (guest) on mount
  useEffect(() => {
    loadCart();
  }, [loadCart]);

  const navLinks = user?.role === 'admin'
    ? [
        { to: '/admin', label: 'Dashboard', end: true },
        { to: '/admin/inventory', label: 'Inventory' },
        { to: '/admin/orders', label: 'Orders' },
        { to: '/admin/customers', label: 'Customers' },
        { to: '/admin/tickets', label: 'Tickets' },
        { to: '/admin/offers', label: 'Offers' },
        { to: '/admin/prescriptions', label: 'Prescriptions' },
      ]
    : [
        { to: '/orders', label: 'Orders' },
        { to: '/prescriptions', label: 'Prescriptions' },
        { to: '/offers', label: 'Offers' },
        { to: '/locator', label: 'Healthcare Locator' },
      ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="bg-surface shadow-sm w-full sticky top-0 z-50 border-b border-outline-variant">
      <div className="flex justify-between items-center w-full px-4 md:px-12 py-4 max-w-app mx-auto">
        {/* Brand */}
        <div className="flex items-center gap-6">
          <Link to="/" className="text-2xl font-bold text-primary tracking-tight flex items-center gap-2">
            <MedCubeLogo size={32} />
            MedCube
          </Link>
          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-4 ml-4">
            {navLinks.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors duration-200 pb-0.5 ${
                    isActive
                      ? 'text-primary border-b-2 border-primary'
                      : 'text-on-surface-variant hover:text-primary'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          {/* Wishlist — customers only */}
          {user?.role !== 'admin' && (
            <button
              onClick={() => navigate('/wishlist')}
              className="relative p-2 rounded-full hover:bg-surface-container transition-colors text-on-surface-variant hover:text-error"
              title="Wishlist"
            >
              <span className="material-symbols-outlined">favorite</span>
              {wishlistCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-error text-on-error text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </button>
          )}
          {/* Cart — customers only */}
          {user?.role !== 'admin' && (
            <button
              onClick={() => navigate('/cart')}
              className="relative p-2 rounded-full hover:bg-surface-container transition-colors text-on-surface-variant hover:text-primary"
              title="Cart"
            >
              <span className="material-symbols-outlined">shopping_cart</span>
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-error text-on-error text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
          )}

          {user ? (
            <>
              <NotificationBell />
              <button
                onClick={() => navigate('/profile')}
                className="p-2 rounded-full hover:bg-surface-container transition-colors text-primary hidden md:block"
                title={`${user.first_name} ${user.last_name}`}
              >
                <span className="material-symbols-outlined icon-filled">account_circle</span>
              </button>
              {user?.role !== 'admin' && (
                <button
                  onClick={() => navigate('/support')}
                  className="p-2 rounded-full hover:bg-surface-container transition-colors text-on-surface-variant hover:text-primary hidden md:block"
                  title="Help & Support"
                >
                  <span className="material-symbols-outlined">help</span>
                </button>
              )}
              <button
                onClick={handleLogout}
                className="p-2 rounded-full hover:bg-surface-container transition-colors text-on-surface-variant hover:text-primary hidden md:block"
                title="Logout"
              >
                <span className="material-symbols-outlined">logout</span>
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="bg-primary text-on-primary text-sm font-semibold px-4 py-2 rounded-lg hover:bg-primary-container hover:text-on-primary-container transition-colors"
            >
              Sign In
            </Link>
          )}

          {/* Mobile menu */}
          <button
            className="md:hidden p-2 rounded-full hover:bg-surface-container transition-colors"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            <span className="material-symbols-outlined">{mobileOpen ? 'close' : 'menu'}</span>
          </button>
        </div>
      </div>

      {/* Guest mode banner */}
      {!user && (
        <div className="bg-tertiary-container text-on-tertiary-container px-4 py-2 text-center text-xs font-semibold">
          <span className="material-symbols-outlined text-sm align-middle mr-1">info</span>
          You're browsing as Guest. <Link to="/login" className="underline hover:text-on-surface">Sign in</Link> to place orders and track them.
        </div>
      )}

      {/* Mobile dropdown */}
      {mobileOpen && (
        <div className="md:hidden bg-surface border-t border-outline-variant px-4 py-3 flex flex-col gap-2">
          {navLinks.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `text-sm font-medium py-2 px-3 rounded-lg transition-colors ${
                  isActive ? 'bg-surface-container-low text-primary' : 'text-on-surface-variant hover:text-primary'
                }`
              }
              onClick={() => setMobileOpen(false)}
            >
              {l.label}
            </NavLink>
          ))}
          {user && (
            <>
              <NavLink to="/profile" onClick={() => setMobileOpen(false)} className="text-sm font-medium py-2 px-3 rounded-lg text-on-surface-variant hover:text-primary">Profile</NavLink>
              {user.role !== 'admin' && (
                <NavLink to="/support" onClick={() => setMobileOpen(false)} className="text-sm font-medium py-2 px-3 rounded-lg text-on-surface-variant hover:text-primary">Support</NavLink>
              )}
              <button onClick={handleLogout} className="text-sm font-medium py-2 px-3 rounded-lg text-error text-left">Logout</button>
            </>
          )}
        </div>
      )}
    </header>
  );
}
