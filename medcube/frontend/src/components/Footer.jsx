import { Link } from 'react-router-dom';
import MedCubeLogo from './MedCubeLogo';

export default function Footer() {
  return (
    <footer className="bg-surface-container-low border-t border-outline-variant mt-auto">
      <div className="w-full px-4 md:px-12 py-8 flex flex-col md:flex-row justify-between items-center gap-6 max-w-app mx-auto">
        <div className="flex flex-col items-center md:items-start gap-1">
          <Link to="/" className="text-xl font-bold text-secondary flex items-center gap-2">
            <MedCubeLogo size={24} />
            MedCube
          </Link>
          <p className="text-sm text-on-surface-variant">© 2024 MedCube Healthcare. All rights reserved.</p>
        </div>
        <nav className="flex flex-wrap justify-center gap-4 text-sm font-medium">
          {[
            { label: 'Call Support', href: 'tel:+911800000000' },
            { label: 'Email Us', href: 'mailto:support@medcube.com' },
            { label: 'Live Chat', href: '/support' },
            { label: 'Privacy Policy', href: '#' },
            { label: 'Terms of Service', href: '#' },
          ].map((l) => (
            <a key={l.label} href={l.href}
              className="text-on-surface-variant hover:text-secondary underline transition-colors">
              {l.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
