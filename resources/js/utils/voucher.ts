import { VoucherStatus } from '@/types';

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

/** Rentang tanggal: "9 – 10 Des 2026", atau satu tanggal bila sama. */
export function formatDateRange(from: string, to: string): string {
    if (from === to) {
        return formatDateOnly(from);
    }
    return `${formatDateOnly(from)} – ${formatDateOnly(to)}`;
}

export function formatRupiah(value: number | null | undefined): string {
    if (value === null || value === undefined) {
        return '-';
    }
    return `Rp ${value.toLocaleString('id-ID')}`;
}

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
