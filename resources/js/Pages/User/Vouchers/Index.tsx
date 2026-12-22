import UserLayout from '@/Layouts/UserLayout';
import Modal from '@/Components/Modal';
import ConfirmDialog from '@/Components/ConfirmDialog';
import Pagination from '@/Components/Pagination';
import CompleteVoucherModal from '@/Components/Voucher/CompleteVoucherModal';
import VoucherRequestDetails from '@/Components/Voucher/VoucherRequestDetails';
import VoucherStatusBadge from '@/Components/Voucher/VoucherStatusBadge';
import VoucherTypeBadge from '@/Components/Voucher/VoucherTypeBadge';
import { PageProps, Paginated, VoucherPeriodSummary, VoucherRequestRow, VoucherType } from '@/types';
import { formatDateOnly, formatPeriodRange, formatRupiah, VOUCHER_TYPE_LABELS, voucherNumberLabel, voucherNumbers } from '@/utils/voucher';
import { router, useForm } from '@inertiajs/react';
import { FormEvent, useEffect, useState } from 'react';
import { FaBolt, FaChevronDown, FaChevronUp, FaClipboardCheck, FaPlus, FaTicketAlt, FaTimes } from 'react-icons/fa';

interface DepartmentOption {
    department_id: number;
    code: string;
    name: string;
    physical: {
        quota: number;
        used: number;
        remaining: number;
        /** Masih ada request Fisik Pending / On Progress ke departemen ini. */
        has_active: boolean;
        /** Nomor seri yang belum dipakai, urut sesuai yang didaftarkan Admin. */
        serials: string[];
    };
    electric: {
        budget: number;
        used: number;
        remaining: number;
        /** Masih ada request Elektrik Pending / On Progress ke departemen ini. */
        has_active: boolean;
    };
}

interface VouchersIndexProps extends PageProps {
    activePeriod: VoucherPeriodSummary | null;
    departmentOptions: DepartmentOption[];
    requests: Paginated<VoucherRequestRow>;
}

type RequestForm = {
    type: VoucherType | '';
    department_id: string;
    /** Nominal voucher Elektrik (Rupiah), diisi bebas. */
    amount: string;
    /** Nomor seri tiap lembar Fisik; '' = lembar yang belum dipilih nomornya. */
    serial_numbers: string[];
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

/**
 * Ubah banyaknya lembar: nomor yang sudah dipilih dipertahankan, lembar tambahan diisi
 * nomor tersedia berikutnya yang belum dipilih.
 */
const resizeSerials = (current: string[], count: number, available: string[]) => {
    const kept = current.slice(0, count);
    const unused = available.filter((n) => !kept.includes(n));
    return [...kept, ...unused.slice(0, count - kept.length)];
};

export default function VouchersIndex({ activePeriod, departmentOptions = [], requests }: VouchersIndexProps) {
    const rows = requests?.data ?? [];
    const [showRequestModal, setShowRequestModal] = useState(false);
    const [toCancel, setToCancel] = useState<VoucherRequestRow | null>(null);
    const [toComplete, setToComplete] = useState<VoucherRequestRow | null>(null);
    const [expanded, setExpanded] = useState<number | null>(null);
    /** Isian "Jumlah lembar" apa adanya, supaya bisa dikosongkan saat mengetik. */
    const [quantity, setQuantity] = useState('1');

    const form = useForm<RequestForm>({
        type: '',
        department_id: '',
        amount: '',
        serial_numbers: [],
        usage_date: '',
        location_from: '',
        location_to: '',
    });

    const physicalLeft = (d: DepartmentOption) => d.physical.remaining > 0 && d.physical.serials.length > 0;
    const electricLeft = (d: DepartmentOption) => d.electric.remaining > 0;

    /** Departemen yang masih bisa diajukan untuk jenis tertentu. */
    const canRequest = (d: DepartmentOption, type: VoucherType) =>
        type === 'physical' ? physicalLeft(d) && !d.physical.has_active : electricLeft(d) && !d.electric.has_active;

    const typeAvailable = (type: VoucherType) => departmentOptions.some((d) => canRequest(d, type));
    const anyAvailable = typeAvailable('physical') || typeAvailable('electric');

    const selectedType = form.data.type || null;
    const selectedDept = departmentOptions.find((d) => String(d.department_id) === form.data.department_id) ?? null;
    const departmentsForType = selectedType
        ? departmentOptions.filter((d) => (selectedType === 'physical' ? d.physical.quota > 0 : d.electric.budget > 0))
        : [];

    const availableSerials = selectedDept?.physical.serials ?? [];
    /** Lembar terbanyak yang bisa diambil: sisa kuota, dan nomor yang memang tersedia. */
    const maxSheets = selectedDept ? Math.min(selectedDept.physical.remaining, availableSerials.length) : 0;
    const serialError =
        form.errors.serial_numbers ??
        Object.entries(form.errors as Record<string, string>).find(([key]) => key.startsWith('serial_numbers.'))?.[1];
    const amountNumber = Number(form.data.amount);

    // Daftar nomor diperbarui server (mis. nomornya baru dipakai user lain): kosongkan lembar
    // yang nomornya sudah tidak tersedia supaya user memilih ulang.
    useEffect(() => {
        if (form.data.type !== 'physical') return;
        const cleaned = form.data.serial_numbers.map((n) => (availableSerials.includes(n) ? n : ''));
        if (cleaned.some((n, i) => n !== form.data.serial_numbers[i])) form.setData('serial_numbers', cleaned);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [availableSerials]);

    const openRequestModal = () => {
        form.reset();
        form.clearErrors();
        setQuantity('1');
        setShowRequestModal(true);
    };

    const chooseType = (type: VoucherType) => {
        setQuantity('1');
        form.setData((data) => ({ ...data, type, department_id: '', amount: '', serial_numbers: [] }));
    };

    const chooseDepartment = (value: string) => {
        const dept = departmentOptions.find((d) => String(d.department_id) === value);
        setQuantity('1');
        // Fisik: lembar pertama langsung terisi nomor tersedia yang pertama; bisa diganti.
        form.setData((data) => ({
            ...data,
            department_id: value,
            amount: '',
            serial_numbers: data.type === 'physical' && dept ? dept.physical.serials.slice(0, 1) : [],
        }));
    };

    const changeQuantity = (value: string) => {
        setQuantity(value);
        const count = Number(value);
        if (Number.isInteger(count) && count >= 1 && count <= maxSheets) {
            form.setData('serial_numbers', resizeSerials(form.data.serial_numbers, count, availableSerials));
        }
    };

    const setSerialAt = (index: number, value: string) =>
        form.setData(
            'serial_numbers',
            form.data.serial_numbers.map((n, i) => (i === index ? value : n)),
        );

    const quantityInvalid = Number(quantity) !== form.data.serial_numbers.length;

    const submitRequest = (e: FormEvent) => {
        e.preventDefault();
        form.post('/vouchers', {
            preserveScroll: true,
            onSuccess: () => {
                setShowRequestModal(false);
                form.reset();
            },
        });
    };

    const optionLabel = (d: DepartmentOption, type: VoucherType) => {
        const base = `${d.code} – ${d.name}`;
        if (type === 'physical') {
            if (d.physical.has_active) return `${base} (request Anda belum selesai)`;
            if (d.physical.remaining <= 0) return `${base} (kuota habis)`;
            if (!physicalLeft(d)) return `${base} (nomor seri belum disediakan Admin)`;
            return `${base} (sisa ${d.physical.remaining} dari ${d.physical.quota} lembar)`;
        }
        if (d.electric.has_active) return `${base} (request Anda belum selesai)`;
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
                                                {d.physical.has_active && <span className="text-secondary font-semibold"> · request aktif</span>}
                                            </p>
                                        )}
                                        {d.electric.budget > 0 && (
                                            <p className="text-gray-700">
                                                <FaBolt className="inline text-xs text-gray-400 mr-1" aria-hidden />
                                                Elektrik: sisa {formatRupiah(d.electric.remaining)}
                                                {d.electric.has_active && <span className="text-secondary font-semibold"> · request aktif</span>}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-gray-600">Belum ada departemen yang mendapat jatah voucher di periode ini.</p>
                        )}
                        <p className="text-xs text-gray-500 mt-3">
                            Request berikutnya untuk jenis dan departemen yang sama bisa diajukan setelah request sebelumnya Done atau
                            dibatalkan.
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
                                            {r.type === 'physical' && <> · {r.quantity} lembar</>}
                                            {r.type === 'electric' && r.amount !== null && <> · {formatRupiah(r.amount)}</>}
                                        </p>
                                        {voucherNumbers(r) && (
                                            <p className="text-xs text-gray-600 mt-1 break-words">
                                                {voucherNumberLabel(r.type)}: <span className="font-semibold text-gray-800">{voucherNumbers(r)}</span>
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
                                                {type === 'physical' ? 'Voucher kertas, bisa beberapa lembar' : 'Isi nominal sendiri'}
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

                    {/* 3. Jumlah lembar & nomor seri (Fisik) */}
                    {selectedType === 'physical' && (
                        <div>
                            {!selectedDept ? (
                                <>
                                    <p className="block font-semibold text-gray-700 mb-1">Nomor seri voucher</p>
                                    <p className="text-sm text-gray-500">Pilih departemen dulu.</p>
                                </>
                            ) : (
                                <>
                                    <label htmlFor="quantity" className="block font-semibold text-gray-700 mb-1">
                                        Jumlah lembar <span className="text-danger">*</span>
                                    </label>
                                    <input
                                        id="quantity"
                                        type="number"
                                        inputMode="numeric"
                                        min={1}
                                        max={maxSheets}
                                        step={1}
                                        value={quantity}
                                        onChange={(e) => changeQuantity(e.target.value)}
                                        className={`${inputClass(quantityInvalid)} max-w-[8rem] tabular-nums`}
                                        required
                                    />
                                    <p className={`text-xs mt-1 ${quantityInvalid ? 'text-red-500' : 'text-gray-500'}`}>
                                        {quantityInvalid ? `Isi angka 1 sampai ${maxSheets}.` : `Maksimal ${maxSheets} lembar untuk ${selectedDept.code}.`}
                                    </p>

                                    <fieldset className="mt-3">
                                        <legend className="block font-semibold text-gray-700 mb-1">
                                            Nomor seri tiap lembar <span className="text-danger">*</span>
                                        </legend>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
                                            {form.data.serial_numbers.map((value, i) => (
                                                <label key={i} className="flex items-center gap-2 text-sm">
                                                    <span className="w-14 shrink-0 text-xs text-gray-500 tabular-nums">Lembar {i + 1}</span>
                                                    <select
                                                        value={value}
                                                        onChange={(e) => setSerialAt(i, e.target.value)}
                                                        className={`${inputClass(!!serialError && value === '')} py-1.5`}
                                                        aria-label={`Nomor seri lembar ${i + 1}`}
                                                        required
                                                    >
                                                        {value === '' && <option value="">-- Pilih Nomor Seri --</option>}
                                                        {availableSerials
                                                            .filter((n) => n === value || !form.data.serial_numbers.includes(n))
                                                            .map((n) => (
                                                                <option key={n} value={n}>
                                                                    {n}
                                                                </option>
                                                            ))}
                                                    </select>
                                                </label>
                                            ))}
                                        </div>
                                    </fieldset>
                                </>
                            )}
                            {serialError && <p className="text-red-500 text-sm mt-1">{serialError}</p>}
                        </div>
                    )}

                    {/* 3. Nominal (Elektrik) */}
                    {selectedType === 'electric' && (
                        <div>
                            <label htmlFor="amount" className="block font-semibold text-gray-700 mb-1">
                                Nominal (Rp) <span className="text-danger">*</span>
                            </label>
                            {!selectedDept ? (
                                <p className="text-sm text-gray-500">Pilih departemen dulu.</p>
                            ) : (
                                <>
                                    <input
                                        id="amount"
                                        type="number"
                                        inputMode="numeric"
                                        min={1}
                                        max={selectedDept.electric.remaining}
                                        step={1}
                                        value={form.data.amount}
                                        onChange={(e) => form.setData('amount', e.target.value)}
                                        className={`${inputClass(!!form.errors.amount)} tabular-nums`}
                                        placeholder="Contoh: 150000"
                                        required
                                    />
                                    {amountNumber > 0 && <p className="text-xs text-gray-700 mt-1 tabular-nums">{formatRupiah(amountNumber)}</p>}
                                    <p className="text-xs text-gray-500 mt-1">
                                        Sisa budget {selectedDept.code}: {formatRupiah(selectedDept.electric.remaining)}. Nomor Request dibuat otomatis, dan
                                        nominal di form penyelesaian sama dengan nominal ini.
                                    </p>
                                </>
                            )}
                            {form.errors.amount && <p className="text-red-500 text-sm mt-1">{form.errors.amount}</p>}
                        </div>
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
                            disabled={
                                form.processing ||
                                !selectedType ||
                                (selectedType === 'electric' && !(amountNumber > 0)) ||
                                (selectedType === 'physical' &&
                                    (form.data.serial_numbers.length === 0 || form.data.serial_numbers.includes('') || quantityInvalid))
                            }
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
