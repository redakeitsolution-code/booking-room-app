import Modal from '@/Components/Modal';
import { VoucherRequestRow } from '@/types';
import { formatDateOnly } from '@/utils/voucher';
import { useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

interface CancelVoucherModalProps {
    /** null = modal tertutup. */
    request: VoucherRequestRow | null;
    url: (requestId: number) => string;
    onClose: () => void;
    /** Dibatalkan Admin / Sub Admin: alasan wajib diisi. */
    managedByAdmin?: boolean;
}

/** Batalkan request voucher. Fisik beberapa lembar: pilih lembar yang dibatalkan, sisanya tetap berlaku. */
export default function CancelVoucherModal({ request, onClose, ...rest }: CancelVoucherModalProps) {
    return (
        <Modal show={!!request} onClose={onClose} title="Batalkan voucher" maxWidth="md">
            {request && <CancelForm key={request.id} request={request} onClose={onClose} {...rest} />}
        </Modal>
    );
}

function CancelForm({ request, url, onClose, managedByAdmin = false }: CancelVoucherModalProps & { request: VoucherRequestRow }) {
    const form = useForm<{ serial_ids: number[]; cancel_reason: string }>({ serial_ids: [], cancel_reason: '' });
    const errors = form.errors as Record<string, string>;

    const sheets = request.sheets.filter((s) => s.serial_id !== null);
    const selectable = request.type === 'physical' && sheets.length > 1;
    const selected = form.data.serial_ids;
    const allSelected = selected.length === sheets.length;
    const partial = selectable && !allSelected;
    const serialError = Object.entries(errors).find(([key]) => key.startsWith('serial_ids'))?.[1];

    const toggle = (id: number) =>
        form.setData('serial_ids', selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({
            ...(selectable ? { serial_ids: data.serial_ids } : {}),
            ...(managedByAdmin ? { cancel_reason: data.cancel_reason } : {}),
        }));
        form.post(url(request.id), { preserveScroll: true, onSuccess: onClose });
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            <p className="text-sm text-gray-700">
                {managedByAdmin && <>{request.user.name} · </>}
                {request.type_label} · {request.department.code}
                {!selectable && <> · {formatDateOnly(request.usage_date)}</>}. {request.type === 'electric' ? 'Budget' : 'Kuota'} yang dibatalkan
                dikembalikan ke departemen.
            </p>

            {selectable && (
                <fieldset>
                    <legend className="font-semibold text-gray-700 mb-2">Pilih lembar yang dibatalkan</legend>
                    <label className="flex items-center gap-2 mb-2 text-sm font-semibold text-gray-700 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={allSelected}
                            onChange={() => form.setData('serial_ids', allSelected ? [] : sheets.map((s) => s.serial_id as number))}
                        />
                        Semua ({sheets.length} lembar)
                    </label>
                    <ul className="space-y-2 max-h-64 overflow-y-auto">
                        {sheets.map((s) => (
                            <li key={s.serial_id}>
                                <label className="flex items-start gap-2 rounded-lg border border-gray-200 px-3 py-2 cursor-pointer hover:bg-gray-50">
                                    <input
                                        type="checkbox"
                                        className="mt-1"
                                        checked={selected.includes(s.serial_id as number)}
                                        onChange={() => toggle(s.serial_id as number)}
                                    />
                                    <span className="min-w-0 text-sm break-words">
                                        <span className="font-semibold text-gray-900">{s.number}</span>
                                        <span className="block text-gray-600">
                                            {formatDateOnly(s.usage_date)} · {s.location_from} → {s.location_to}
                                        </span>
                                    </span>
                                </label>
                            </li>
                        ))}
                    </ul>
                    {selected.length > 0 && (
                        <p className="text-sm text-gray-700 mt-2">
                            {partial ? `${sheets.length - selected.length} lembar lainnya tetap berlaku.` : 'Seluruh request akan dibatalkan.'}
                        </p>
                    )}
                    {serialError && <p className="text-red-500 text-sm mt-1">{serialError}</p>}
                </fieldset>
            )}

            {managedByAdmin && (
                <div>
                    <label htmlFor="cancel_reason" className="block font-semibold text-gray-700 mb-1">
                        Alasan <span className="text-danger">*</span>
                    </label>
                    <textarea
                        id="cancel_reason"
                        value={form.data.cancel_reason}
                        onChange={(e) => form.setData('cancel_reason', e.target.value)}
                        rows={3}
                        maxLength={500}
                        className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                            errors.cancel_reason ? 'border-red-500' : 'border-gray-300'
                        }`}
                        placeholder="Contoh: Perjalanan dibatalkan"
                        required
                    />
                    {errors.cancel_reason && <p className="text-red-500 text-sm mt-1">{errors.cancel_reason}</p>}
                </div>
            )}

            <div className="flex justify-end gap-2">
                <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-lg font-semibold">
                    Kembali
                </button>
                <button
                    type="submit"
                    disabled={form.processing || (selectable && selected.length === 0)}
                    className="px-4 py-2 bg-danger text-white rounded-lg font-semibold hover:bg-red-600 disabled:opacity-60"
                >
                    {partial && selected.length > 0 ? `Batalkan ${selected.length} Lembar` : 'Batalkan Request'}
                </button>
            </div>
        </form>
    );
}
