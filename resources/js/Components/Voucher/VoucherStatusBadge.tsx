import { VoucherStatus } from '@/types';
import { VOUCHER_STATUS_LABELS, VOUCHER_STATUS_STYLES } from '@/utils/voucher';

export default function VoucherStatusBadge({ status }: { status: VoucherStatus }) {
    return (
        <span
            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${VOUCHER_STATUS_STYLES[status]}`}
        >
            {VOUCHER_STATUS_LABELS[status]}
        </span>
    );
}
