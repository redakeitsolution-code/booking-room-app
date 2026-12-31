import Modal from '@/Components/Modal';
import { VoucherRequestRow, VoucherSheet } from '@/types';
import { formatDateOnly, formatRupiah, voucherNumberLabel } from '@/utils/voucher';
import { useForm } from '@inertiajs/react';
import { FormEvent, useEffect, useState } from 'react';

interface CompleteVoucherModalProps {
    /** Request yang diselesaikan; null = modal tertutup. */
    request: VoucherRequestRow | null;
    onClose: () => void;
    /** Admin / Sub Admin mengisi atas nama pemohon. */
    onBehalf?: boolean;
}

type SheetForm = {
    nominal: string;
    hull_number: string;
    driver_name: string;
    photo: File | null;
};

const inputClass = (hasError: boolean) =>
    `w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
        hasError ? 'border-red-500' : 'border-gray-300'
    }`;

function PhotoPreview({ file }: { file: File }) {
    const [url, setUrl] = useState<string | null>(null);

    useEffect(() => {
        const objectUrl = URL.createObjectURL(file);
        setUrl(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [file]);

    return url ? <img src={url} alt="Pratinjau foto" className="mt-2 max-h-48 rounded-lg border border-gray-200" /> : null;
}

/** Isian satu lembar voucher (satu perjalanan). */
function SheetFields({
    index,
    sheet,
    request,
    value,
    onChange,
    error,
}: {
    index: number;
    sheet: VoucherSheet;
    request: VoucherRequestRow;
    value: SheetForm;
    onChange: (change: Partial<SheetForm>) => void;
    error: (field: keyof SheetForm) => string | undefined;
}) {
    const id = (field: string) => `sheet-${index}-${field}`;
    const message = (field: keyof SheetForm) => error(field) && <p className="text-red-500 text-sm mt-1">{error(field)}</p>;

    return (
        <fieldset className="rounded-lg border border-gray-200 p-3 md:p-4 space-y-4 min-w-0">
            <div className="text-sm text-gray-700">
                {request.sheets.length > 1 && (
                    <p className="font-semibold text-primary">
                        Lembar {index + 1} dari {request.sheets.length}
                    </p>
                )}
                {sheet.number && (
                    <p>
                        {voucherNumberLabel(request.type)}: <span className="font-semibold">{sheet.number}</span>
                    </p>
                )}
                <p>
                    {formatDateOnly(sheet.usage_date)} · {sheet.location_from} → {sheet.location_to}
                </p>
            </div>

            {request.type === 'electric' ? (
                <div>
                    <p className="block font-semibold text-gray-700 mb-1">Nominal</p>
                    <p className="px-3 py-2 rounded-lg bg-gray-50 border border-gray-200 text-gray-900 font-semibold">{formatRupiah(request.amount)}</p>
                    <p className="text-xs text-gray-500 mt-1">Otomatis sesuai nominal yang diajukan.</p>
                </div>
            ) : (
                <div>
                    <label htmlFor={id('nominal')} className="block font-semibold text-gray-700 mb-1">
                        Nominal (Rp) <span className="text-danger">*</span>
                    </label>
                    <input
                        id={id('nominal')}
                        type="number"
                        inputMode="numeric"
                        min={1}
                        step={1}
                        value={value.nominal}
                        onChange={(e) => onChange({ nominal: e.target.value })}
                        className={inputClass(!!error('nominal'))}
                        placeholder="Contoh: 150000"
                        required
                    />
                    {Number(value.nominal) > 0 && <p className="text-xs text-gray-500 mt-1">{formatRupiah(Number(value.nominal))}</p>}
                    {message('nominal')}
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label htmlFor={id('hull')} className="block font-semibold text-gray-700 mb-1">
                        Nomor Lambung <span className="text-danger">*</span>
                    </label>
                    <input
                        id={id('hull')}
                        type="text"
                        value={value.hull_number}
                        onChange={(e) => onChange({ hull_number: e.target.value })}
                        className={inputClass(!!error('hull_number'))}
                        placeholder="Contoh: BB 1234"
                        maxLength={50}
                        required
                    />
                    {message('hull_number')}
                </div>
                <div>
                    <label htmlFor={id('driver')} className="block font-semibold text-gray-700 mb-1">
                        Nama Driver <span className="text-danger">*</span>
                    </label>
                    <input
                        id={id('driver')}
                        type="text"
                        value={value.driver_name}
                        onChange={(e) => onChange({ driver_name: e.target.value })}
                        className={inputClass(!!error('driver_name'))}
                        maxLength={100}
                        required
                    />
                    {message('driver_name')}
                </div>
            </div>

            <div>
                <label htmlFor={id('photo')} className="block font-semibold text-gray-700 mb-1">
                    Foto <span className="text-danger">*</span>
                </label>
                <input
                    id={id('photo')}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => onChange({ photo: e.target.files?.[0] ?? null })}
                    className="block w-full text-sm text-gray-700 file:mr-3 file:px-4 file:py-2 file:rounded-lg file:border-0 file:bg-primary file:text-white file:font-semibold hover:file:bg-primary-dark"
                    required
                />
                <p className="text-xs text-gray-500 mt-1">JPG, PNG, atau WEBP. Maksimal 2 MB.</p>
                {value.photo && <PhotoPreview file={value.photo} />}
                {message('photo')}
            </div>
        </fieldset>
    );
}

function CompleteVoucherForm({ request, onClose, onBehalf }: { request: VoucherRequestRow; onClose: () => void; onBehalf: boolean }) {
    const form = useForm<{ sheets: SheetForm[] }>({
        sheets: request.sheets.map(() => ({ nominal: '', hull_number: '', driver_name: '', photo: null })),
    });
    const errors = form.errors as Record<string, string | undefined>;
    const total = form.data.sheets.reduce((sum, s) => sum + (Number(s.nominal) || 0), 0);

    const updateSheet = (index: number, change: Partial<SheetForm>) =>
        form.setData((data) => ({ ...data, sheets: data.sheets.map((s, i) => (i === index ? { ...s, ...change } : s)) }));

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(`/vouchers/${request.id}/complete`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => onClose(),
        });
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            <div className="rounded-lg bg-blue-50 border border-blue-100 px-4 py-3 text-sm text-gray-700">
                <p className="font-semibold text-primary">
                    {request.type_label} · {request.department.code}
                    {request.type === 'physical' && ` · ${request.quantity} lembar`}
                </p>
                {request.sheets.length > 1 && <p>Isi data perjalanan untuk setiap lembar.</p>}
                {onBehalf && (
                    <p className="mt-1 text-gray-600">
                        Diisi atas nama <span className="font-semibold">{request.user.name}</span>.
                    </p>
                )}
            </div>

            {request.sheets.map((sheet, i) => (
                <SheetFields
                    key={sheet.serial_id ?? i}
                    index={i}
                    sheet={sheet}
                    request={request}
                    value={form.data.sheets[i]}
                    onChange={(change) => updateSheet(i, change)}
                    error={(field) => errors[`sheets.${i}.${field}`]}
                />
            ))}
            {errors.sheets && <p className="text-red-500 text-sm">{errors.sheets}</p>}

            {request.type === 'physical' && request.sheets.length > 1 && (
                <p className="flex justify-between rounded-lg bg-gray-50 border border-gray-200 px-3 py-2 font-semibold text-gray-900">
                    <span>Total nominal</span>
                    <span className="tabular-nums">{formatRupiah(total)}</span>
                </p>
            )}

            {form.progress && (
                <div className="h-2 rounded-full bg-blue-100 overflow-hidden" aria-label="Mengunggah foto">
                    <div className="h-full bg-primary transition-all" style={{ width: `${form.progress.percentage ?? 0}%` }} />
                </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-lg font-semibold">
                    Batal
                </button>
                <button
                    type="submit"
                    disabled={form.processing}
                    className="px-4 py-2 bg-secondary text-white rounded-lg font-semibold hover:bg-green-600 disabled:opacity-60"
                >
                    {form.processing ? 'Menyimpan...' : 'Simpan & Selesai'}
                </button>
            </div>
        </form>
    );
}

/**
 * Form penyelesaian voucher: nominal, nomor lambung, nama driver, dan 1 foto untuk tiap lembar.
 * Voucher Elektrik hanya satu isian, dan nominalnya otomatis = nominal yang diajukan.
 */
export default function CompleteVoucherModal({ request, onClose, onBehalf = false }: CompleteVoucherModalProps) {
    if (!request) {
        return null;
    }

    return (
        <Modal show onClose={onClose} title="Form Penyelesaian Voucher" maxWidth="lg">
            <CompleteVoucherForm key={request.id} request={request} onClose={onClose} onBehalf={onBehalf} />
        </Modal>
    );
}
