import Modal from '@/Components/Modal';
import { VoucherRequestRow } from '@/types';
import { formatDateOnly, formatRupiah, voucherNumberLabel, voucherNumbers } from '@/utils/voucher';
import { useForm } from '@inertiajs/react';
import { FormEvent, useEffect, useState } from 'react';

interface CompleteVoucherModalProps {
    /** Request yang diselesaikan; null = modal tertutup. */
    request: VoucherRequestRow | null;
    onClose: () => void;
    /** Admin / Sub Admin mengisi atas nama pemohon. */
    onBehalf?: boolean;
}

type CompleteForm = {
    nominal: string;
    hull_number: string;
    driver_name: string;
    photo: File | null;
};

const inputClass = (hasError: boolean) =>
    `w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
        hasError ? 'border-red-500' : 'border-gray-300'
    }`;

/**
 * Form penyelesaian voucher: nominal, nomor lambung, nama driver, 1 foto.
 * Voucher Elektrik tidak mengisi nominal: nominal otomatis = nominal yang diajukan.
 */
export default function CompleteVoucherModal({ request, onClose, onBehalf = false }: CompleteVoucherModalProps) {
    const form = useForm<CompleteForm>({ nominal: '', hull_number: '', driver_name: '', photo: null });
    const [preview, setPreview] = useState<string | null>(null);

    useEffect(() => {
        form.reset();
        form.clearErrors();
        setPreview(null);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [request?.id]);

    useEffect(() => {
        return () => {
            if (preview) {
                URL.revokeObjectURL(preview);
            }
        };
    }, [preview]);

    if (!request) {
        return null;
    }

    const onPhotoChange = (file: File | null) => {
        form.setData('photo', file);
        setPreview(file ? URL.createObjectURL(file) : null);
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(`/vouchers/${request.id}/complete`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => onClose(),
        });
    };

    const nominalNumber = Number(form.data.nominal);
    const isElectric = request.type === 'electric';

    return (
        <Modal show={!!request} onClose={onClose} title="Form Penyelesaian Voucher" maxWidth="lg">
            <div className="mb-4 rounded-lg bg-blue-50 border border-blue-100 px-4 py-3 text-sm text-gray-700">
                <p className="font-semibold text-primary">
                    {request.type_label} · {request.department.code} · {formatDateOnly(request.usage_date)}
                </p>
                {voucherNumbers(request) && (
                    <p>
                        {voucherNumberLabel(request.type)}: <span className="font-semibold">{voucherNumbers(request)}</span>
                        {request.type === 'physical' && <span className="text-gray-500"> ({request.quantity} lembar)</span>}
                    </p>
                )}
                <p>
                    {request.location_from} → {request.location_to}
                </p>
                {onBehalf && (
                    <p className="mt-1 text-gray-600">
                        Diisi atas nama <span className="font-semibold">{request.user.name}</span>.
                    </p>
                )}
            </div>

            <form onSubmit={submit} className="space-y-4">
                {isElectric ? (
                    <div>
                        <p className="block font-semibold text-gray-700 mb-1">Nominal</p>
                        <p className="px-3 py-2 rounded-lg bg-gray-50 border border-gray-200 text-gray-900 font-semibold">
                            {formatRupiah(request.amount)}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">Otomatis sesuai nominal yang diajukan.</p>
                    </div>
                ) : (
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1">
                            Nominal (Rp) <span className="text-danger">*</span>
                            {request.quantity > 1 && <span className="font-normal text-gray-500"> · total {request.quantity} lembar</span>}
                        </label>
                        <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            step={1}
                            value={form.data.nominal}
                            onChange={(e) => form.setData('nominal', e.target.value)}
                            className={inputClass(!!form.errors.nominal)}
                            placeholder="Contoh: 150000"
                            required
                        />
                        {nominalNumber > 0 && <p className="text-xs text-gray-500 mt-1">{formatRupiah(nominalNumber)}</p>}
                        {form.errors.nominal && <p className="text-red-500 text-sm mt-1">{form.errors.nominal}</p>}
                    </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1">
                            Nomor Lambung <span className="text-danger">*</span>
                        </label>
                        <input
                            type="text"
                            value={form.data.hull_number}
                            onChange={(e) => form.setData('hull_number', e.target.value)}
                            className={inputClass(!!form.errors.hull_number)}
                            placeholder="Contoh: BB 1234"
                            maxLength={50}
                            required
                        />
                        {form.errors.hull_number && <p className="text-red-500 text-sm mt-1">{form.errors.hull_number}</p>}
                    </div>
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1">
                            Nama Driver <span className="text-danger">*</span>
                        </label>
                        <input
                            type="text"
                            value={form.data.driver_name}
                            onChange={(e) => form.setData('driver_name', e.target.value)}
                            className={inputClass(!!form.errors.driver_name)}
                            maxLength={100}
                            required
                        />
                        {form.errors.driver_name && <p className="text-red-500 text-sm mt-1">{form.errors.driver_name}</p>}
                    </div>
                </div>

                <div>
                    <label className="block font-semibold text-gray-700 mb-1">
                        Foto <span className="text-danger">*</span>
                    </label>
                    <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => onPhotoChange(e.target.files?.[0] ?? null)}
                        className="block w-full text-sm text-gray-700 file:mr-3 file:px-4 file:py-2 file:rounded-lg file:border-0 file:bg-primary file:text-white file:font-semibold hover:file:bg-primary-dark"
                        required
                    />
                    <p className="text-xs text-gray-500 mt-1">JPG, PNG, atau WEBP. Maksimal 2 MB.</p>
                    {preview && (
                        <img src={preview} alt="Pratinjau foto" className="mt-2 max-h-48 rounded-lg border border-gray-200" />
                    )}
                    {form.errors.photo && <p className="text-red-500 text-sm mt-1">{form.errors.photo}</p>}
                </div>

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
        </Modal>
    );
}
