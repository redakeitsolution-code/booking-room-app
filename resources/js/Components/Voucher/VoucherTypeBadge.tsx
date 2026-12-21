import { VoucherType } from '@/types';
import { VOUCHER_TYPE_LABELS } from '@/utils/voucher';
import { FaBolt, FaTicketAlt } from 'react-icons/fa';

/**
 * Jenis voucher: Fisik / Elektrik. Gaya netral (garis tepi) supaya tidak
 * tertukar dengan badge status yang berwarna.
 */
export default function VoucherTypeBadge({ type }: { type: VoucherType }) {
    const Icon = type === 'electric' ? FaBolt : FaTicketAlt;

    return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap border border-gray-300 text-gray-700 bg-white">
            <Icon className="text-[0.65rem] text-gray-500" aria-hidden />
            {VOUCHER_TYPE_LABELS[type]}
        </span>
    );
}
