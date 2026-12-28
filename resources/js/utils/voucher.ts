import { VoucherRequestRow, VoucherStatus, VoucherType } from '@/types';

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/** "2026-12-09" → "9 Des 2026" (tanggal tanpa jam, tidak dipengaruhi timezone browser). */
export function formatDateOnly(value: string | null | undefined): string {
    if (!value) {
        return '-';
    }
    const [y, m, d] = value.slice(0, 10).split('-').map(Number);
    if (!y || !m || !d) {
        return value;
    }
    return `${d} ${monthNames[m - 1]} ${y}`;
}

/** "2026-12-01" → "Des 2026". */
export function formatMonth(value: string): string {
    return formatDateOnly(value).replace(/^\d+ /, '');
}

/**
 * Masa berlaku periode: "1 Des 2026 – 31 Des 2026", atau "mulai 1 Des 2026 (berjalan)"
 * bila belum ada periode berikutnya.
 */
export function formatPeriodRange(start: string, end: string | null | undefined): string {
    return end ? `${formatDateOnly(start)} – ${formatDateOnly(end)}` : `mulai ${formatDateOnly(start)} (berjalan)`;
}

export function formatRupiah(value: number | null | undefined): string {
    if (value === null || value === undefined) {
        return '-';
    }
    return `Rp ${value.toLocaleString('id-ID')}`;
}

/** Rupiah ringkas untuk label sempit: Rp 1,5 jt / Rp 250 rb. */
export function formatRupiahCompact(value: number): string {
    if (value >= 1_000_000_000) {
        return `Rp ${(value / 1_000_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} M`;
    }
    if (value >= 1_000_000) {
        return `Rp ${(value / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
    }
    if (value >= 1_000) {
        return `Rp ${(value / 1_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} rb`;
    }
    return `Rp ${value.toLocaleString('id-ID')}`;
}

/** Nomor seri disimpan tanpa spasi di ujung dan huruf besar (sama dengan di server). */
export function normalizeSerial(value: string): string {
    return value.trim().toUpperCase();
}

/** Pisahkan teks tempelan (baris baru, koma, titik koma, atau tab) menjadi daftar nomor seri. */
export function parseSerials(text: string): string[] {
    return text
        .split(/[\n\r\t,;]+/)
        .map(normalizeSerial)
        .filter(Boolean);
}

/** "SED-008", 3 → SED-008, SED-009, SED-010. Kosong bila nomor awal tidak diakhiri angka. */
export function serialSequence(start: string, count: number): string[] {
    const match = start.trim().toUpperCase().match(/^(.*?)(\d+)$/);
    if (!match || !Number.isInteger(count) || count < 1) {
        return [];
    }
    const [, prefix, digits] = match;
    // BigInt: nomor seri bisa lebih panjang dari batas angka aman JavaScript.
    return Array.from({ length: count }, (_, i) => prefix + (BigInt(digits) + BigInt(i)).toString().padStart(digits.length, '0'));
}

/** Satu lembar voucher Fisik di tabel nomor seri. */
export interface SerialRow {
    /** Penanda baris di layar, tidak dikirim ke server. */
    key: number;
    value: string;
    /** Sudah dipakai request: tidak bisa diubah atau dihapus. */
    used: boolean;
}

let lastKey = 0;

export const serialRow = (value = '', used = false): SerialRow => ({ key: ++lastKey, value, used });

/** Nomor yang terisi di tabel, siap dikirim. */
export const serialValues = (rows: SerialRow[]): string[] => rows.map((r) => normalizeSerial(r.value)).filter(Boolean);

/** Label nomor voucher: Fisik memakai nomor seri lembar, Elektrik memakai Nomor Request. */
export const voucherNumberLabel = (type: VoucherType) => (type === 'electric' ? 'Nomor Request' : 'Nomor seri');

/** Nomor voucher untuk ditampilkan, dipisah koma. Kosong bila belum ada. */
export const voucherNumbers = (r: Pick<VoucherRequestRow, 'type' | 'serial_numbers' | 'request_number'>) =>
    (r.type === 'electric' ? (r.request_number ? [r.request_number] : []) : r.serial_numbers).join(', ');

export const VOUCHER_TYPES: VoucherType[] = ['physical', 'electric'];

export const VOUCHER_TYPE_LABELS: Record<VoucherType, string> = {
    physical: 'Fisik',
    electric: 'Elektrik',
};

export const VOUCHER_STATUS_LABELS: Record<VoucherStatus, string> = {
    pending: 'Pending',
    on_progress: 'On Progress',
    done: 'Done',
    cancelled: 'Cancel',
};

export const VOUCHER_STATUS_STYLES: Record<VoucherStatus, string> = {
    pending: 'bg-orange-100 text-warning',
    on_progress: 'bg-blue-100 text-primary',
    done: 'bg-green-100 text-secondary',
    cancelled: 'bg-gray-200 text-gray-600',
};

export const VOUCHER_STATUSES: VoucherStatus[] = ['pending', 'on_progress', 'done', 'cancelled'];
