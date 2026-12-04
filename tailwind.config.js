/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // ——— Dari DESIGN.md §5 (jangan diubah) ———
      colors: {
        deep: '#0B2B3C', mid: '#16697A', light: '#5FD3BC', 'mid-dark': '#114A5C',
        surface: '#F7FAFB', card: '#FFFFFF', ink: '#191C1D', 'ink-2': '#5B6B6E', 'ink-3': '#8A9A9D',
        line: '#CFE3E6', tint: '#E8F5F3', 'tint-2': '#C9F3EA',
        ok: '#2FB58F', warn: '#E9B949', 'warn-bg': '#FDF5E3', error: '#D64545',
        chart: { 1: '#0B2B3C', 2: '#16697A', 3: '#2E8F95', 4: '#5FD3BC', 5: '#A8E8DB', 6: '#C9F3EA' },
      },
      fontFamily: { sans: ['Poppins', 'system-ui', 'sans-serif'] },
      borderRadius: { card: '16px', btn: '14px', input: '12px', sheet: '24px' },
      boxShadow: {
        card: '0 4px 16px rgba(11,43,60,0.08)',
        lift: '0 8px 24px rgba(11,43,60,0.14)',
      },
      backgroundImage: {
        'sisa-grad': 'linear-gradient(135deg, #0B2B3C 0%, #16697A 55%, #5FD3BC 100%)',
      },
      // ——— Tipografi DESIGN.md §2 ———
      fontSize: {
        display: ['32px', { lineHeight: '40px', fontWeight: '700' }],
        h1: ['22px', { lineHeight: '30px', fontWeight: '600' }],
        h2: ['17px', { lineHeight: '24px', fontWeight: '600' }],
        body: ['15px', { lineHeight: '22px', fontWeight: '400' }],
        small: ['13px', { lineHeight: '18px', fontWeight: '400' }],
        label: ['12px', { lineHeight: '16px', fontWeight: '500', letterSpacing: '0.3px' }],
        kpi: ['28px', { lineHeight: '34px', fontWeight: '700' }],
      },
      // ——— Animasi 200–250 ms ———
      keyframes: {
        fade: { from: { opacity: '0' }, to: { opacity: '1' } },
        'slide-up': { from: { transform: 'translateY(100%)' }, to: { transform: 'translateY(0)' } },
        'toast-in': { from: { opacity: '0', transform: 'translateY(16px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        pop: { from: { opacity: '0', transform: 'scale(0.85)' }, to: { opacity: '1', transform: 'scale(1)' } },
        scan: { '0%, 100%': { top: '8%' }, '50%': { top: '88%' } },
        shimmer: { '0%': { backgroundPosition: '-200px 0' }, '100%': { backgroundPosition: '200px 0' } },
      },
      animation: {
        fade: 'fade 220ms ease-out both',
        'slide-up': 'slide-up 240ms ease-out both',
        'toast-in': 'toast-in 220ms ease-out both',
        pop: 'pop 250ms ease-out both',
        scan: 'scan 1.8s ease-in-out infinite',
        shimmer: 'shimmer 1.2s linear infinite',
      },
    },
  },
  plugins: [],
};
