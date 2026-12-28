import { VoucherRequestRow } from '@/types';
import { formatDateTimeInAppTimezone } from '@/utils/appTimezone';
import { formatDateOnly, formatRupiah, voucherNumberLabel, voucherNumbers } from '@/utils/voucher';
import { ReactNode } from 'react';
import { FaExternalLinkAlt } from 'react-icons/fa';

function Item({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div>
            <dt className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{label}</dt>
            <dd className="text-sm text-gray-800 mt-0.5 break-words">{children}</dd>
        </div>
    );
}

/**
 * Rincian satu request voucher (jenis, nomor seri, tanggal, rute, validasi, penyelesaian, cancel).
 * Dipakai di halaman Voucher Saya, Kelola Request, dan Laporan.
 */
export default function VoucherRequestDetails({ request, showRequester = false }: { request: VoucherRequestRow; showRequester?: boolean }) {
    const r = request;

    return (
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3">
            {showRequester && (
                <Item label="Pemohon">
                    {r.user.name}
                    {r.user.personal_number && <span className="text-gray-500"> · {r.user.personal_number}</span>}
                </Item>
            )}
            <Item label="Departemen">
                {r.department.name} ({r.department.code})
            </Item>
            <Item label="Periode">{r.period.name}</Item>
            <Item label="Jenis">
                {r.type_label}
                {r.type === 'physical' && <span className="text-gray-500"> · {r.quantity} lembar</span>}
                {r.type === 'electric' && r.amount !== null && <span className="text-gray-500"> · nominal {formatRupiah(r.amount)}</span>}
            </Item>
            <Item label={voucherNumberLabel(r.type)}>
                {voucherNumbers(r) || (
                    <span className="text-gray-500">{r.type === 'electric' ? 'Dibuat otomatis saat validasi' : 'Dipilih Admin saat validasi'}</span>
                )}
            </Item>
            <Item label="Tanggal">{formatDateOnly(r.usage_date)}</Item>
            <Item label="Rute">
                {r.location_from} → {r.location_to}
            </Item>
            <Item label="Diajukan">{formatDateTimeInAppTimezone(r.created_at)}</Item>
            {r.validated_at && (
                <Item label="Divalidasi">
                    {formatDateTimeInAppTimezone(r.validated_at)}
                    {r.validated_by_name && <span className="text-gray-500"> oleh {r.validated_by_name}</span>}
                </Item>
            )}

            {r.status === 'done' && (
                <>
                    <Item label="Nominal">{formatRupiah(r.nominal)}</Item>
                    <Item label="Nomor Lambung">{r.hull_number}</Item>
                    <Item label="Nama Driver">{r.driver_name}</Item>
                    <Item label="Diselesaikan">
                        {formatDateTimeInAppTimezone(r.completed_at)}
                        {r.completed_by_name && !r.completed_by_owner && (
                            <span className="text-gray-500"> · diisi oleh {r.completed_by_name}</span>
                        )}
                    </Item>
                    {r.photo_url && (
                        <Item label="Foto">
                            <a
                                href={r.photo_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-primary font-semibold hover:underline"
                            >
                                Lihat foto <FaExternalLinkAlt className="text-xs" />
                            </a>
                        </Item>
                    )}
                </>
            )}

            {r.status === 'cancelled' && (
                <>
                    <Item label="Dibatalkan">
                        {formatDateTimeInAppTimezone(r.cancelled_at)}
                        {r.cancelled_by_name && (
                            <span className="text-gray-500">
                                {' '}
                                oleh {r.cancelled_by_owner ? 'pemohon' : r.cancelled_by_name}
                            </span>
                        )}
                    </Item>
                    {r.cancel_reason && <Item label="Alasan Cancel">{r.cancel_reason}</Item>}
                </>
            )}
        </dl>
    );
}
