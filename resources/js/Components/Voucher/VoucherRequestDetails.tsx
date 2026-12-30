import { CancelledVoucherSheet, VoucherRequestRow, VoucherSheet } from '@/types';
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

function PhotoLink({ url }: { url: string }) {
    return (
        <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary font-semibold hover:underline">
            Lihat foto <FaExternalLinkAlt className="text-xs" />
        </a>
    );
}

/** Rute, dan setelah Done data penyelesaian, satu lembar dari request beberapa lembar. */
function SheetCard({ sheet, index, done }: { sheet: VoucherSheet; index: number; done: boolean }) {
    return (
        <li className="rounded-lg border border-gray-200 p-3">
            <p className="text-sm font-semibold text-gray-900 mb-2">
                Lembar {index + 1}
                {sheet.number && <span> · {sheet.number}</span>}
            </p>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                <Item label="Tanggal">{formatDateOnly(sheet.usage_date)}</Item>
                <Item label="Rute">
                    {sheet.location_from} → {sheet.location_to}
                </Item>
                {done && (
                    <>
                        {sheet.nominal !== null && <Item label="Nominal">{formatRupiah(sheet.nominal)}</Item>}
                        <Item label="Nomor Lambung">{sheet.hull_number ?? '-'}</Item>
                        <Item label="Nama Driver">{sheet.driver_name ?? '-'}</Item>
                        {sheet.photo_url && (
                            <Item label="Foto">
                                <PhotoLink url={sheet.photo_url} />
                            </Item>
                        )}
                    </>
                )}
            </dl>
        </li>
    );
}

function CancelledSheetItem({ sheet }: { sheet: CancelledVoucherSheet }) {
    return (
        <li className="text-sm text-gray-600 break-words">
            <span className="font-semibold text-gray-800">{sheet.number}</span> · {formatDateOnly(sheet.usage_date)} · {sheet.location_from} →{' '}
            {sheet.location_to}
            <span className="block text-xs text-gray-500">
                Dibatalkan {formatDateTimeInAppTimezone(sheet.cancelled_at)}
                {sheet.cancelled_by_name && <> oleh {sheet.cancelled_by_owner ? 'pemohon' : sheet.cancelled_by_name}</>}
                {sheet.cancel_reason && <>. Alasan: {sheet.cancel_reason}</>}
            </span>
        </li>
    );
}

/**
 * Rincian satu request voucher (jenis, nomor seri, tanggal, rute, validasi, penyelesaian, cancel).
 * Request beberapa lembar menampilkan tanggal, rute, dan penyelesaian per lembar.
 * Dipakai di halaman Voucher Saya, Kelola Request, dan Laporan.
 */
export default function VoucherRequestDetails({ request, showRequester = false }: { request: VoucherRequestRow; showRequester?: boolean }) {
    const r = request;
    /** Hanya satu perjalanan: datanya langsung di daftar utama. */
    const single = r.sheets.length === 1 ? r.sheets[0] : null;

    return (
        <>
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
                {single && (
                    <>
                        <Item label="Tanggal">{formatDateOnly(single.usage_date)}</Item>
                        <Item label="Rute">
                            {single.location_from} → {single.location_to}
                        </Item>
                    </>
                )}
                <Item label="Diajukan">{formatDateTimeInAppTimezone(r.created_at)}</Item>
                {r.validated_at && (
                    <Item label="Divalidasi">
                        {formatDateTimeInAppTimezone(r.validated_at)}
                        {r.validated_by_name && <span className="text-gray-500"> oleh {r.validated_by_name}</span>}
                    </Item>
                )}

                {r.status === 'done' && (
                    <>
                        <Item label={single ? 'Nominal' : 'Total Nominal'}>{formatRupiah(r.nominal)}</Item>
                        {single && (
                            <>
                                <Item label="Nomor Lambung">{single.hull_number}</Item>
                                <Item label="Nama Driver">{single.driver_name}</Item>
                            </>
                        )}
                        <Item label="Diselesaikan">
                            {formatDateTimeInAppTimezone(r.completed_at)}
                            {r.completed_by_name && !r.completed_by_owner && (
                                <span className="text-gray-500"> · diisi oleh {r.completed_by_name}</span>
                            )}
                        </Item>
                        {single?.photo_url && (
                            <Item label="Foto">
                                <PhotoLink url={single.photo_url} />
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
            {!single && (
                <ul className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-3">
                    {r.sheets.map((s, i) => (
                        <SheetCard key={s.serial_id ?? i} sheet={s} index={i} done={r.status === 'done'} />
                    ))}
                </ul>
            )}
            {r.cancelled_sheets.length > 0 && (
                <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-3">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                        {r.cancelled_sheets.length} lembar dibatalkan sebagian
                    </p>
                    <ul className="space-y-2">
                        {r.cancelled_sheets.map((s) => (
                            <CancelledSheetItem key={s.serial_id} sheet={s} />
                        ))}
                    </ul>
                </div>
            )}
        </>
    );
}
