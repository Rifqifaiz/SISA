import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Toast } from './Toast';

/**
 * Tata letak adaptif per permukaan:
 * - Mobile-first (bingkai ponsel 412 px di desktop, penuh di HP): Splash, Peran, Tentang, Web Warga, Aplikasi Lokasi.
 * - Desktop-first responsif: Konsol Operator (#/konsol) dan Portal PBF (#/pbf).
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const isWideSurface = pathname.startsWith('/konsol') || pathname.startsWith('/pbf');

  if (isWideSurface) {
    return (
      <div className="desktop-stage">
        {children}
        <Toast fixed />
      </div>
    );
  }

  return (
    <div className="phone-stage">
      <div className="phone" id="phone">
        {children}
        <Toast />
      </div>
    </div>
  );
}
