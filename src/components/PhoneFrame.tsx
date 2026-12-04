import type { ReactNode } from 'react';
import { Toast } from './Toast';

/**
 * Di layar ≥ 500 px: aplikasi tampil di bingkai HP 390 × 844 di tengah.
 * Di HP asli: layar penuh. Elemen overlay (toast, sheet) menempel ke .phone.
 */
export function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="phone-stage">
      <div className="phone" id="phone">
        {children}
        <Toast />
      </div>
    </div>
  );
}
