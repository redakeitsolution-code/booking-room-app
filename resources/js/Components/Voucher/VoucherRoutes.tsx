import { VoucherRequestRow } from '@/types';
import { formatDateOnly } from '@/utils/voucher';

const MAX_LINES = 3;

/**
 * Tanggal & rute tiap perjalanan di sebuah request, satu baris per perjalanan.
 * Lembar dengan tanggal dan rute yang sama (mis. request lama) ditulis sekali.
 */
export default function VoucherRoutes({ request }: { request: VoucherRequestRow }) {
    const lines = [...new Set(request.sheets.map((s) => `${formatDateOnly(s.usage_date)} · ${s.location_from} → ${s.location_to}`))];
    const hidden = lines.length - MAX_LINES;

    return (
        <>
            {lines.slice(0, MAX_LINES).map((line) => (
                <span key={line} className="block break-words">
                    {line}
                </span>
            ))}
            {hidden > 0 && <span className="block text-xs text-gray-500">+{hidden} perjalanan lain, lihat Detail</span>}
        </>
    );
}
