import { PRODUCTS, type Product } from '../data/products';

const BANDS = ['#16697A', '#2E8F95', '#0B2B3C', '#5FD3BC', '#A8E8DB'];

/** Ilustrasi kotak obat SVG berisi nama produk fiktif (pengganti foto contoh). */
export function PackIllustration({
  product,
  glossy = false,
  className = '',
  title,
}: {
  product: Product;
  glossy?: boolean;
  className?: string;
  title?: string;
}) {
  const band = BANDS[Math.max(0, PRODUCTS.findIndex((p) => p.id === product.id)) % BANDS.length];
  const label = title ?? `Kemasan ${product.name}`;

  if (product.form === 'Suspensi') {
    return (
      <svg viewBox="0 0 120 96" className={className} role="img" aria-label={label}>
        <rect x="46" y="6" width="28" height="13" rx="3" fill={band} />
        <rect x="50" y="19" width="20" height="7" fill="#CFE3E6" />
        <rect x="34" y="26" width="52" height="64" rx="11" fill="#FFFFFF" stroke="#CFE3E6" strokeWidth="1.5" />
        <rect x="35" y="44" width="50" height="30" fill="#E8F5F3" />
        <text x="60" y="58" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0B2B3C" fontFamily="Poppins, sans-serif">
          Antasa
        </text>
        <text x="60" y="68" textAnchor="middle" fontSize="6.5" fill="#5B6B6E" fontFamily="Poppins, sans-serif">
          Sirup · {product.strength}
        </text>
        <path d="M40 34 Q42 30 46 30" stroke="#FFFFFF" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.9" />
      </svg>
    );
  }

  const count = product.unit === 'kapsul' ? '10 kapsul' : '10 tablet';
  return (
    <svg viewBox="0 0 120 96" className={className} role="img" aria-label={label}>
      <polygon points="16,28 32,16 108,16 92,28" fill="#E8F5F3" stroke="#CFE3E6" strokeWidth="1" />
      <polygon points="92,28 108,16 108,72 92,84" fill="#CFE3E6" />
      <rect x="16" y="28" width="76" height="56" fill="#FFFFFF" stroke="#CFE3E6" strokeWidth="1" />
      <rect x="16" y="28" width="76" height="11" fill={band} />
      <text x="21" y="54" fontSize="10.5" fontWeight="700" fill="#0B2B3C" fontFamily="Poppins, sans-serif">
        {product.name}
      </text>
      <text x="21" y="64" fontSize="7" fill="#5B6B6E" fontFamily="Poppins, sans-serif">
        {product.active}
      </text>
      <text x="21" y="76" fontSize="6.5" fill="#8A9A9D" fontFamily="Poppins, sans-serif">
        {product.strength} · {count}
      </text>
      {glossy && (
        <g>
          <rect x="4" y="58" width="58" height="34" rx="5" fill="#CFE3E6" stroke="#8A9A9D" strokeWidth="0.8" />
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <ellipse cx={14 + i * 13} cy="68" rx="5" ry="3.6" fill="#FFFFFF" stroke="#8A9A9D" strokeWidth="0.6" />
              <ellipse cx={14 + i * 13} cy="82" rx="5" ry="3.6" fill="#FFFFFF" stroke="#8A9A9D" strokeWidth="0.6" />
            </g>
          ))}
          <line x1="10" y1="90" x2="36" y2="60" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" opacity="0.85" />
          <line x1="40" y1="90" x2="52" y2="74" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
        </g>
      )}
    </svg>
  );
}
