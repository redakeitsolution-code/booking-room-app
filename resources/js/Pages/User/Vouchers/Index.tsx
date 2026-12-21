import UserLayout from '@/Layouts/UserLayout';
import Modal from '@/Components/Modal';
import ConfirmDialog from '@/Components/ConfirmDialog';
import Pagination from '@/Components/Pagination';
import CompleteVoucherModal from '@/Components/Voucher/CompleteVoucherModal';
import VoucherRequestDetails from '@/Components/Voucher/VoucherRequestDetails';
import VoucherStatusBadge from '@/Components/Voucher/VoucherStatusBadge';
import VoucherTypeBadge from '@/Components/Voucher/VoucherTypeBadge';
import { PageProps, Paginated, VoucherPeriodSummary, VoucherRequestRow, VoucherType } from '@/types';
import { formatDateOnly, formatPeriodRange, formatRupiah, VOUCHER_TYPE_LABELS } from '@/utils/voucher';
import { router, useForm } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import { FaBolt, FaChevronDown, FaChevronUp, FaClipboardCheck, FaPlus, FaTicketAlt, FaTimes } from 'react-icons/fa';

interface DepartmentOption {
    department_id: number;
    code: string;
    name: string;
    physical: {
        quota: number;
        used: number;
        remaining: number;
        already_requested: boolean;
        /** Nomor seri yang belum dipakai, urut sesuai yang didaftarkan Admin. */
        serials: string[];
    };
    electric: {
        budget: number;
        used: number;
        remaining: number;
        already_requested: boolean;
    };
}

interface VouchersIndexProps extends PageProps {
    activePeriod: VoucherPeriodSummary | null;
    departmentOptions: DepartmentOption[];
    /** Pecahan voucher elektrik yang aktif (Rupiah), urut dari kecil. */
    denominations: number[];
    requests: Paginated<VoucherRequestRow>;
}

type RequestForm = {
    type: VoucherType | '';
    department_id: string;
    denomination: string;
    serial_number: string;
    usage_date: string;
    location_from: string;
    location_to: string;
};

const todayIso = () => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

const inputClass = (hasError: boolean) =>
    `w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${hasError ? 'border-red-500' : 'border-gray-300'}`;

export default function VouchersIndex({ activePeriod, departmentOptions = [], denominations = [], requests }: VouchersIndexProps) {
    const rows = requests?.data ?? [];
    const [showRequestModal, setShowRequestModal] = useState(false);
    const [toCancel, setToCancel] = useState<VoucherRequestRow | null>(null);
    const [toComplete, setToComplete] = useState<VoucherRequestRow | null>(null);
    const [expanded, setExpanded] = useState<number | null>(null);

    const form = useForm<RequestForm>({
        type: '',
        department_id: '',
        denomination: '',
        serial_number: '',
        usage_date: '',
        location_from: '',
        location_to: '',
    });

    const physicalLeft = (d: DepartmentOption) => d.physical.remaining > 0 && d.physical.serials.length > 0;
    const electricLeft = (d: DepartmentOption) => denominations.some((amount) => amount <= d.electric.remaining);

    /** Departemen yang masih bisa diajukan untuk jenis tertentu. */
    const canRequest = (d: DepartmentOption, type: VoucherType) =>
        type === 'physical'
            ? physicalLeft(d) && !d.physical.already_requested
            : electricLeft(d) && !d.electric.already_requested;

    const typeAvailable = (type: VoucherType) => departmentOptions.some((d) => canRequest(d, type));
    const anyAvailable = typeAvailable('physical') || typeAvailable('electric');

    const selectedType = form.data.type || null;
    const selectedDept = departmentOptions.find((d) => String(d.department_id) === form.data.department_id) ?? null;
    const departmentsForType = selectedType
        ? departmentOptions.filter((d) => (selectedType === 'physical' ? d.physical.quota > 0 : d.electric.budget > 0))
        : [];

    const openRequestModal = () => {
        form.reset();
        form.clearErrors();
        setShowRequestModal(true);
    };

    const chooseType = (type: VoucherType) => {
        form.setData((data) => ({ ...data, type, department_id: '', denomination: '', serial_number: '' }));
    };

    const chooseDepartment = (value: string) => {
        form.setData((data) => ({ ...data, department_id: value, denomination: '', serial_number: '' }));
    };

    const submitRequest = (e: FormEvent) => {
        e.preventDefault();
        form.post('/vouchers', {
            preserveScroll: true,
            onSuccess: () => {
                setShowRequestModal(false);
                form.reset();
            },
            // Nomornya baru saja dipakai user lain: daftar sudah diperbarui, minta pilih lagi.
            onError: (errors) => {
                if (errors.serial_number) form.setData('serial_number', '');
            },
        });
    };

    const optionLabel = (d: DepartmentOption, type: VoucherType) => {
        const base = `${d.code} – ${d.name}`;
        if (type === 'physical') {
            if (d.physical.already_requested) return `${base} (sudah Anda ajukan)`;
            if (d.physical.remaining <= 0) return `${base} (kuota habis)`;
            if (!physicalLeft(d)) return `${base} (nomor seri belum disediakan Admin)`;
            return `${base} (sisa ${d.physical.remaining} dari ${d.physical.quota} lembar)`;
        }
        if (d.electric.already_requested) return `${base} (sudah Anda ajukan)`;
        if (!electricLeft(d)) return `${base} (budget habis)`;
        return `${base} (sisa ${formatRupiah(d.electric.remaining)})`;
    };

    return (
        <UserLayout>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 md:mb-6 pb-3 md:pb-4 border-b-2 border-gray-200">
                <h2 className="text-2xl md:text-3xl font-bold text-primary">Voucher Saya</h2>
                <button
                    type="button"
                    onClick={openRequestModal}
                    disabled={!activePeriod || !anyAvailable}
                    className="inline-flex items-center gap-2 px-4 md:px-6 py-2 md:py-3 bg-secondary text-white rounded-lg font-semibold hover:bg-green-600 shadow-md disabled:opacity-50 disabled:cursor-not-allowed w-full sm:w-auto justify-center"
                >
                    <FaPlus /> Request Voucher
                </button>
            </div>

            {/* Periode aktif & sisa jatah */}
            <div className="bg-white rounded-xl shadow-custom p-4 md:p-5 mb-4 md:mb-6">
                {activePeriod ? (
                    <>
                        <div className="flex items-center gap-2 mb-3">
                            <FaTicketAlt className="text-primary" />
                            <p className="font-semibold text-gray-800">
                                Periode {activePeriod.name}
                                <span className="font-normal text-gray-500"> · {formatPeriodRange(activePeriod.start_date, activePeriod.end_date)}</span>
                            </p>
                        </div>
                        {departmentOptions.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                {departmentOptions.map((d) => (
                                    <div key={d.department_id} className="rounded-lg border border-gray-200 px-3 py-2 text-sm" title={d.name}>
                                        <p className="font-semibold text-gray-900">{d.code}</p>
                                        {d.physical.quota > 0 && (
                                            <p className="text-gray-700">
                                                <FaTicketAlt className="inline text-xs text-gray-400 mr-1" aria-hidden />
                                                Fisik: sisa {d.physical.remaining}/{d.physical.quota} lembar
                                                {d.physical.already_requested && <span className="text-secondary font-semibold"> · sudah diajukan</span>}
                                            </p>
                                        )}
                                        {d.electric.budget > 0 && (
                                            <p className="text-gray-700">
                                                <FaBolt className="inline text-xs text-gray-400 mr-1" aria-hidden />
                                                Elektrik: sisa {formatRupiah(d.electric.remaining)}
                                                {d.electric.already_requested && <span className="text-secondary font-semibold"> · sudah diajukan</span>}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-gray-600">Belum ada departemen yang mendapat jatah voucher di periode ini.</p>
                        )}
                        <p className="text-xs text-gray-500 mt-3">
                            Tiap user bisa mengajukan 1 voucher per jenis (Fisik / Elektrik) per departemen dalam satu periode.
                        </p>
                    </>
                ) : (
                    <p className="text-gray-600">Belum ada periode voucher yang aktif. Request voucher bisa diajukan setelah Admin membuka periode baru.</p>
                )}
            </div>

            {/* Daftar request */}
            {rows.length === 0 ? (
                <div className="bg-white rounded-xl shadow-custom p-10 text-center text-gray-500">Belum ada request voucher.</div>
            ) : (
                <div className="space-y-3">
                    {rows.map((r) => {
                        const isOpen = expanded === r.id;

                        return (
                            <div key={r.id} className="bg-white rounded-xl shadow-custom p-4 md:p-5">
                                <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-2 mb-1">
                                            <VoucherStatusBadge status={r.status} />
                                            <VoucherTypeBadge type={r.type} />
                                            <span className="font-semibold text-gray-900">{r.department.code}</span>
                                            <span className="text-sm text-gray-500">· {r.period.name}</span>
                                        </div>
                                        <p className="text-sm text-gray-700">
                                            {formatDateOnly(r.usage_date)} · {r.location_from} → {r.location_to}
                                            {r.type === 'electric' && r.denomination !== null && <> · {formatRupiah(r.denomination)}</>}
                                        </p>
                                        {r.serial_number && (
                                            <p className="text-xs text-gray-600 mt-1">
                                                Nomor seri: <span className="font-semibold text-gray-800">{r.serial_number}</span>
                                            </p>
                                        )}
                                        {r.status === 'pending' && <p className="text-xs text-gray-500 mt-1">Menunggu validasi Admin / Sub Admin departemen.</p>}
                                        {r.status === 'on_progress' && (
                                            <p className="text-xs text-primary mt-1">Sudah divalidasi. Setelah perjalanan, isi form penyelesaian.</p>
                                        )}
                                        {r.status === 'cancelled' && r.cancel_reason && (
                                            <p className="text-xs text-gray-600 mt-1">Alasan: {r.cancel_reason}</p>
                                        )}
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {r.status === 'on_progress' && (
                                            <button
                                                type="button"
                                                onClick={() => setToComplete(r)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-secondary text-white text-sm rounded-lg font-semibold hover:bg-green-600"
                                            >
                                                <FaClipboardCheck /> Isi Form Penyelesaian
                                            </button>
                                        )}
                                        {r.status === 'pending' && (
                                            <button
                                                type="button"
                                                onClick={() => setToCancel(r)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-danger text-danger text-sm rounded-lg font-semibold hover:bg-red-50"
                                            >
                                                <FaTimes /> Batalkan
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => setExpanded(isOpen ? null : r.id)}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm text-primary font-semibold hover:bg-blue-50 rounded-lg"
                                            aria-expanded={isOpen}
                                        >
                                            Detail {isOpen ? <FaChevronUp /> : <FaChevronDown />}
                                        </button>
                                    </div>
                                </div>
                                {isOpen && (
                                    <div className="mt-4 pt-4 border-t border-gray-100">
                                        <VoucherRequestDetails request={r} />
                                    </div>
                                )}
                            </div>
                        );
                    })}
                    <div className="bg-white rounded-xl shadow-custom overflow-hidden">
                        <Pagination paginator={requests} />
                    </div>
                </div>
            )}

            {/* Modal request */}
            <Modal show={showRequestModal} onClose={() => setShowRequestModal(false)} title="Request Voucher" maxWidth="lg">
                <form onSubmit={submitRequest} className="space-y-4">
                    {/* 1. Jenis */}
                    <fieldset>
                        <legend className="block font-semibold text-gray-700 mb-1">
                            Jenis voucher <span className="text-danger">*</span>
                        </legend>
                        <div className="grid grid-cols-2 gap-3">
                            {(['physical', 'electric'] as VoucherType[]).map((type) => {
                                const available = typeAvailable(type);
                                const selected = form.data.type === type;
                                const Icon = type === 'electric' ? FaBolt : FaTicketAlt;

                                return (
                                    <label
                                        key={type}
                                        className={`flex items-start gap-2 rounded-lg border-2 px-3 py-2.5 cursor-pointer transition-colors ${
                                            selected ? 'border-primary bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                                        } ${available ? '' : 'opacity-50 cursor-not-allowed'}`}
                                    >
                                        <input
                                            type="radio"
                                            name="type"
                                            value={type}
                                            checked={selected}
                                            disabled={!available}
                                            onChange={() => chooseType(type)}
                                            className="mt-1"
                                        />
                                        <span>
                                            <span className="flex items-center gap-1.5 font-semibold text-gray-900">
                                                <Icon className="text-gray-500 text-sm" aria-hidden /> {VOUCHER_TYPE_LABELS[type]}
                                            </span>
                                            <span className="block text-xs text-gray-500">
                                                {type === 'physical' ? 'Voucher kertas' : 'Pilih pecahan nominal'}
                                            </span>
                                            {!available && <span className="block text-xs text-gray-500">Tidak tersedia saat ini</span>}
                                        </span>
                                    </label>
                                );
                            })}
                        </div>
                        {form.errors.type && <p className="text-red-500 text-sm mt-1">{form.errors.type}</p>}
                    </fieldset>

                    {/* 2. Departemen */}
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1">
                            Departemen <span className="text-danger">*</span>
                        </label>
                        <select
                            value={form.data.department_id}
                            onChange={(e) => chooseDepartment(e.target.value)}
                            disabled={!selectedType}
                            className={`${inputClass(!!form.errors.department_id)} disabled:bg-gray-50 disabled:text-gray-400`}
                            required
                        >
                            <option value="">{selectedType ? '-- Pilih Departemen --' : 'Pilih jenis voucher dulu'}</option>
                            {selectedType &&
                                departmentsForType.map((d) => (
                                    <option key={d.department_id} value={d.department_id} disabled={!canRequest(d, selectedType)}>
                                        {optionLabel(d, selectedType)}
                                    </option>
                                ))}
                        </select>
                        {form.errors.department_id && <p className="text-red-500 text-sm mt-1">{form.errors.department_id}</p>}
                    </div>

                    {/* 3. Nomor seri (Fisik) */}
                    {selectedType === 'physical' && (
                        <div>
                            <label htmlFor="serial_number" className="block font-semibold text-gray-700 mb-1">
                                Nomor seri voucher <span className="text-danger">*</span>
                            </label>
                            <select
                                id="serial_number"
                                value={form.data.serial_number}
                                onChange={(e) => form.setData('serial_number', e.target.value)}
                                disabled={!selectedDept}
                                className={`${inputClass(!!form.errors.serial_number)} disabled:bg-gray-50 disabled:text-gray-400`}
                                required
                            >
                                <option value="">{selectedDept ? '-- Pilih Nomor Seri --' : 'Pilih departemen dulu'}</option>
                                {selectedDept?.physical.serials.map((number) => (
                                    <option key={number} value={number}>
                                        {number}
                                    </option>
                                ))}
                            </select>
                            {form.errors.serial_number && <p className="text-red-500 text-sm mt-1">{form.errors.serial_number}</p>}
                        </div>
                    )}

                    {/* 3. Pecahan (Elektrik) */}
                    {selectedType === 'electric' && (
                        <fieldset>
                            <legend className="block font-semibold text-gray-700 mb-1">
                                Pecahan <span className="text-danger">*</span>
                            </legend>
                            {!selectedDept ? (
                                <p className="text-sm text-gray-500">Pilih departemen dulu.</p>
                            ) : (
                                <>
                                    <div className="flex flex-wrap gap-2">
                                        {denominations.map((amount) => {
                                            const fits = amount <= selectedDept.electric.remaining;
                                            const selected = form.data.denomination === String(amount);

                                            return (
                                                <label
                                                    key={amount}
                                                    className={`px-3 py-1.5 rounded-lg border-2 text-sm font-semibold cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary ${
                                                        selected ? 'border-primary bg-blue-50 text-primary' : 'border-gray-200 text-gray-800 hover:border-gray-300'
                                                    } ${fits ? '' : 'opacity-40 cursor-not-allowed'}`}
                                                    title={fits ? undefined : 'Sisa budget departemen tidak cukup untuk pecahan ini'}
                                                >
                                                    <input
                                                        type="radio"
                                                        name="denomination"
                                                        value={amount}
                                                        checked={selected}
                                                        disabled={!fits}
                                                        onChange={() => form.setData('denomination', String(amount))}
                                                        className="sr-only"
                                                    />
                                                    {formatRupiah(amount)}
                                                </label>
                                            );
                                        })}
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1">
                                        Sisa budget {selectedDept.code}: {formatRupiah(selectedDept.electric.remaining)}. Nomor seri dibuat otomatis, dan nominal di
                                        form penyelesaian sama dengan pecahan.
                                    </p>
                                </>
                            )}
                            {form.errors.denomination && <p className="text-red-500 text-sm mt-1">{form.errors.denomination}</p>}
                        </fieldset>
                    )}

                    {/* 4. Tanggal & lokasi */}
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1">
                            Tanggal <span className="text-danger">*</span>
                        </label>
                        <input
                            type="date"
                            min={todayIso()}
                            value={form.data.usage_date}
                            onChange={(e) => form.setData('usage_date', e.target.value)}
                            className={inputClass(!!form.errors.usage_date)}
                            required
                        />
                        {form.errors.usage_date && <p className="text-red-500 text-sm mt-1">{form.errors.usage_date}</p>}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block font-semibold text-gray-700 mb-1">
                                Location From <span className="text-danger">*</span>
                            </label>
                            <input
                                type="text"
                                value={form.data.location_from}
                                onChange={(e) => form.setData('location_from', e.target.value)}
                                className={inputClass(!!form.errors.location_from)}
                                placeholder="Contoh: Kantor Pusat"
                                maxLength={255}
                                required
                            />
                            {form.errors.location_from && <p className="text-red-500 text-sm mt-1">{form.errors.location_from}</p>}
                        </div>
                        <div>
                            <label className="block font-semibold text-gray-700 mb-1">
                                Location To <span className="text-danger">*</span>
                            </label>
                            <input
                                type="text"
                                value={form.data.location_to}
                                onChange={(e) => form.setData('location_to', e.target.value)}
                                className={inputClass(!!form.errors.location_to)}
                                placeholder="Contoh: Bandara Soekarno-Hatta"
                                maxLength={255}
                                required
                            />
                            {form.errors.location_to && <p className="text-red-500 text-sm mt-1">{form.errors.location_to}</p>}
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={() => setShowRequestModal(false)} className="px-4 py-2 border border-gray-300 rounded-lg font-semibold">
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={form.processing || !selectedType || (selectedType === 'electric' && !form.data.denomination)}
                            className="px-4 py-2 bg-primary text-white rounded-lg font-semibold hover:bg-primary-dark disabled:opacity-60"
                        >
                            Ajukan
                        </button>
                    </div>
                </form>
            </Modal>

            <CompleteVoucherModal request={toComplete} onClose={() => setToComplete(null)} />

            <ConfirmDialog
                show={!!toCancel}
                title="Batalkan request voucher?"
                message={
                    toCancel
                        ? `Request ${toCancel.type_label} ke ${toCancel.department.code} (${formatDateOnly(toCancel.usage_date)}) akan dibatalkan dan ${
                              toCancel.type === 'electric' ? 'budgetnya' : 'kuotanya'
                          } dikembalikan.`
                        : ''
                }
                confirmText="Ya, Batalkan"
                cancelText="Tidak"
                type="warning"
                onConfirm={() => {
                    if (toCancel) {
                        router.post(`/vouchers/${toCancel.id}/cancel`, {}, { preserveScroll: true, onFinish: () => setToCancel(null) });
                    }
                }}
                onCancel={() => setToCancel(null)}
            />
        </UserLayout>
    );
}
