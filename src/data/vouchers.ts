import type { VoucherCatalogItem } from '../types';

/** Katalog voucher Poin SISA yang seluruhnya dibiayai mitra (beban kas SISA Rp0). */
export const VOUCHER_CATALOG: VoucherCatalogItem[] = [
  {
    id: 'vcr-kantin-ui',
    title: 'Voucher Kantin Kampus Rp5.000',
    partner: 'Kantin Fakultas & Dallas Kampus UI (Simulasi)',
    category: 'Kantin Kampus',
    description: 'Potongan langsung Rp5.000 untuk pembelian makanan/minuman di gerai kantin mitra kampus.',
    cost: 20,
    note: 'Voucher dibiayai mitra.',
  },
  {
    id: 'vcr-koperasi-ui',
    title: 'Voucher Koperasi Kampus Rp10.000',
    partner: 'Koperasi Mahasiswa Mitra Kampus (Simulasi)',
    category: 'Koperasi Kampus',
    description: 'Potongan belanja alat tulis, fotokopi, atau kebutuhan harian di koperasi kampus.',
    cost: 40,
    note: 'Voucher dibiayai mitra.',
  },
  {
    id: 'vcr-otc-15',
    title: 'Diskon 15% Produk OTC Non-Obat Keras',
    partner: 'Apotek Sehat Depok & Jaringan Apotek Mitra',
    category: 'Apotek Mitra (OTC)',
    description: 'Berlaku untuk vitamin, plester, masker, dan produk perawatan diri non-obat keras.',
    cost: 20,
    note: 'Voucher dibiayai mitra · Khusus produk non-obat keras.',
  },
  {
    id: 'vcr-otc-10rb',
    title: 'Potongan Rp10.000 Suplemen & Alat Kesehatan OTC',
    partner: 'Apotek Mitra Paket Cabang Depok',
    category: 'Apotek Mitra (OTC)',
    description: 'Diskon untuk pembelian produk kesehatan bebas (OTC) tanpa resep di apotek mitra.',
    cost: 35,
    note: 'Voucher dibiayai mitra · Khusus produk non-obat keras.',
  },
];
