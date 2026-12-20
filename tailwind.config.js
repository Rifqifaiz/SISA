/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Palet utama proposal Catalyst 2027
        deep: '#0B2B3C',
        mid: '#16697A',
        'mid-2': '#1F8A8F',
        'mid-dark': '#114A5C',
        light: '#5FD3BC',
        surface: '#F4F8F9',
        card: '#FFFFFF',
        ink: '#13242D',
        'ink-2': '#4D616B',
        'ink-3': '#7B8F99',
        line: '#D4E3E7',
        tint: '#E7F4F4',
        'tint-2': '#CCF0E8',
        // Warna kompartemen & status
        compA: '#C2544B',
        'compA-bg': '#FDECEC',
        compB: '#16697A',
        'compB-bg': '#E6F3F6',
        compC: '#3D9A5B',
        'compC-bg': '#E9F6EE',
        ok: '#3D9A5B',
        warn: '#C98A1B',
        'warn-bg': '#FDF4E3',
        error: '#C2544B',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['Poppins', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: '14px',
        btn: '12px',
        input: '10px',
        sheet: '22px',
      },
      boxShadow: {
        card: '0 4px 16px rgba(11, 43, 60, 0.06)',
        lift: '0 10px 28px rgba(11, 43, 60, 0.12)',
      },
      backgroundImage: {
        'sisa-grad': 'linear-gradient(135deg, #0B2B3C 0%, #16697A 55%, #1F8A8F 82%, #5FD3BC 100%)',
      },
      fontSize: {
        display: ['30px', { lineHeight: '38px', fontWeight: '700' }],
        h1: ['21px', { lineHeight: '28px', fontWeight: '600' }],
        h2: ['16px', { lineHeight: '23px', fontWeight: '600' }],
        body: ['14px', { lineHeight: '21px', fontWeight: '400' }],
        small: ['13px', { lineHeight: '18px', fontWeight: '400' }],
        label: ['12px', { lineHeight: '16px', fontWeight: '500', letterSpacing: '0.2px' }],
        kpi: ['26px', { lineHeight: '32px', fontWeight: '700' }],
      },
      keyframes: {
        fade: { from: { opacity: '0' }, to: { opacity: '1' } },
        'slide-up': { from: { transform: 'translateY(100%)' }, to: { transform: 'translateY(0)' } },
        'toast-in': { from: { opacity: '0', transform: 'translateY(14px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        pop: { from: { opacity: '0', transform: 'scale(0.92)' }, to: { opacity: '1', transform: 'scale(1)' } },
        scan: { '0%, 100%': { top: '10%' }, '50%': { top: '86%' } },
      },
      animation: {
        fade: 'fade 200ms ease-out both',
        'slide-up': 'slide-up 240ms ease-out both',
        'toast-in': 'toast-in 220ms ease-out both',
        pop: 'pop 220ms ease-out both',
        scan: 'scan 1.8s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
