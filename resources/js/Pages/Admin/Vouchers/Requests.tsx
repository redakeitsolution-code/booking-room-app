import ManagerLayout from '@/Layouts/ManagerLayout';
import Modal from '@/Components/Modal';
import Pagination from '@/Components/Pagination';
import CompleteVoucherModal from '@/Components/Voucher/CompleteVoucherModal';
import VoucherRequestDetails from '@/Components/Voucher/VoucherRequestDetails';
import VoucherRoutes from '@/Components/Voucher/VoucherRoutes';
import VoucherStatusBadge from '@/Components/Voucher/VoucherStatusBadge';
import VoucherTypeBadge from '@/Components/Voucher/VoucherTypeBadge';
import { PageProps, Paginated, VoucherRequestRow, VoucherStatus, VoucherType } from '@/types';
import {
    formatDateOnly,
    formatRupiah,
    VOUCHER_STATUS_LABELS,
    VOUCHER_STATUSES,
    VOUCHER_TYPE_LABELS,
    VOUCHER_TYPES,
    voucherNumberLabel,
    voucherNumbers,
} from '@/utils/voucher';
import { router, useForm, usePage } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import { FaCheck, FaChevronDown, FaChevronUp, FaClipboardCheck, FaSearch, FaTimes } from 'react-icons/fa';

type StatusFilter = 'all' | VoucherStatus;

interface Filters {
    status: StatusFilter;
    period_id: string;
    department_id: string;
    type: 'all' | VoucherType;
    search: string;
}

interface RequestsProps extends PageProps {
    requests: Paginated<VoucherRequestRow>;
    filters: Filters;
    statusCounts: Record<StatusFilter, number>;
    periods: { id: number; name: string }[];
    departments: { id: number; code: string; name: string }[];
    /** Nomor seri yang bisa dipilih, per id request Fisik Pending yang belum punya nomor. */
    availableSerials: Record<number, string[]>;
}

export default function VoucherRequests({ requests, filters, statusCounts, periods = [], departments = [], availableSerials = {} }: RequestsProps) {
    const { auth } = usePage<RequestsProps>().props;
    const isAdmin = auth.user.role === 'admin';
    const rows = requests?.data ?? [];

    const [searchTerm, setSearchTerm] = useState(filters.search);
    const [expanded, setExpanded] = useState<number | null>(null);
    const [toValidate, setToValidate] = useState<VoucherRequestRow | null>(null);
    const [toCancel, setToCancel] = useState<VoucherRequestRow | null>(null);
    const [toComplete, setToComplete] = useState<VoucherRequestRow | null>(null);

    const cancelForm = useForm({ cancel_reason: '' });
    const validateForm = useForm({ serial_number: '' });

    const applyFilters = (overrides: Partial<Filters> = {}) => {
        router.get(
            '/admin/voucher-requests',
            { ...filters, search: searchTerm, ...overrides },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    // Request baru sudah punya nomor seri; hanya request Fisik lama yang nomornya dipilih di sini.
    const needsSerial = !!toValidate && toValidate.type === 'physical' && toValidate.serial_numbers.length === 0;
    const serialOptions = toValidate ? (availableSerials[toValidate.id] ?? []) : [];

    const openValidate = (r: VoucherRequestRow) => {
        // Nomor tersedia yang pertama langsung terpilih; bisa diganti.
        validateForm.setData('serial_number', availableSerials[r.id]?.[0] ?? '');
        validateForm.clearErrors();
        setToValidate(r);
    };

    const submitValidate = (e: FormEvent) => {
        e.preventDefault();
        if (!toValidate) return;
        validateForm.post(`/admin/voucher-requests/${toValidate.id}/validate`, {
            preserveScroll: true,
            onSuccess: () => setToValidate(null),
        });
    };

    const openCancel = (r: VoucherRequestRow) => {
        cancelForm.reset();
        cancelForm.clearErrors();
        setToCancel(r);
    };

    const submitCancel = (e: FormEvent) => {
        e.preventDefault();
        if (!toCancel) return;
        cancelForm.post(`/admin/voucher-requests/${toCancel.id}/cancel`, {
            preserveScroll: true,
            onSuccess: () => setToCancel(null),
        });
    };

    const tabs: StatusFilter[] = ['all', ...VOUCHER_STATUSES];

    return (
        <ManagerLayout>
            <div className="mb-4 md:mb-6 pb-3 md:pb-4 border-b-2 border-gray-200">
                <h2 className="text-2xl md:text-3xl font-bold text-primary">Request Voucher</h2>
                <p className="text-sm text-gray-600 mt-1">
                    {isAdmin
                        ? 'Semua departemen. Validasi request Pending, lalu form penyelesaian diisi user (atau Anda bila user sibuk).'
                        : `Departemen yang Anda pegang: ${departments.map((d) => d.code).join(', ')}.`}
                </p>
            </div>

            {/* Filter */}
            <div className="bg-white rounded-xl shadow-custom p-3 md:p-4 mb-4 md:mb-6 space-y-3">
                <div className="flex flex-wrap gap-2">
                    {tabs.map((s) => (
                        <button
                            key={s}
                            type="button"
                            onClick={() => applyFilters({ status: s })}
                            className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                                filters.status === s ? 'bg-primary text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                        >
                            {s === 'all' ? 'Semua' : VOUCHER_STATUS_LABELS[s]}
                            <span className={`ml-1.5 ${filters.status === s ? 'text-blue-100' : 'text-gray-500'}`}>{statusCounts[s] ?? 0}</span>
                        </button>
                    ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <select
                        value={filters.period_id}
                        onChange={(e) => applyFilters({ period_id: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        aria-label="Filter periode"
                    >
                        <option value="all">Semua periode</option>
                        {periods.map((p) => (
                            <option key={p.id} value={String(p.id)}>
                                {p.name}
                            </option>
                        ))}
                    </select>
                    <select
                        value={filters.department_id}
                        onChange={(e) => applyFilters({ department_id: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        aria-label="Filter departemen"
                    >
                        <option value="all">Semua departemen</option>
                        {departments.map((d) => (
                            <option key={d.id} value={String(d.id)}>
                                {d.code} – {d.name}
                            </option>
                        ))}
                    </select>
                    <select
                        value={filters.type}
                        onChange={(e) => applyFilters({ type: e.target.value as Filters['type'] })}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        aria-label="Filter jenis voucher"
                    >
                        <option value="all">Semua jenis</option>
                        {VOUCHER_TYPES.map((t) => (
                            <option key={t} value={t}>
                                {VOUCHER_TYPE_LABELS[t]}
                            </option>
                        ))}
                    </select>
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilters({ search: searchTerm });
                        }}
                        className="relative"
                    >
                        <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Cari nama / PN / nomor seri / request"
                            aria-label="Cari nama, personal number, nomor seri, atau Nomor Request"
                            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                    </form>
                </div>
            </div>

            {rows.length === 0 ? (
                <div className="bg-white rounded-xl shadow-custom p-10 text-center text-gray-500">Tidak ada request voucher untuk filter ini.</div>
            ) : (
                <div className="space-y-3">
                    {rows.map((r) => {
                        const isOpen = expanded === r.id;

                        return (
                            <div key={r.id} className="bg-white rounded-xl shadow-custom p-4 md:p-5">
                                <div className="flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-4">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-2 mb-1">
                                            <VoucherStatusBadge status={r.status} />
                                            <VoucherTypeBadge type={r.type} />
                                            <span className="font-semibold text-gray-900">{r.user.name}</span>
                                            {r.user.personal_number && <span className="text-sm text-gray-500">{r.user.personal_number}</span>}
                                        </div>
                                        <p className="text-sm text-gray-700">
                                            <span className="font-semibold">{r.department.code}</span> · {r.period.name}
                                            {r.type === 'physical' && <> · {r.quantity} lembar</>}
                                            {r.type === 'electric' && r.amount !== null && <> · {formatRupiah(r.amount)}</>}
                                        </p>
                                        <p className="text-sm text-gray-600">
                                            <VoucherRoutes request={r} />
                                        </p>
                                        <p className="text-sm text-gray-600 break-words">
                                            {voucherNumberLabel(r.type)}:{' '}
                                            {voucherNumbers(r) ? (
                                                <span className="font-semibold text-gray-900">{voucherNumbers(r)}</span>
                                            ) : (
                                                <span className="text-gray-400">belum ada</span>
                                            )}
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {r.status === 'pending' && (
                                            <button
                                                type="button"
                                                onClick={() => openValidate(r)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white text-sm rounded-lg font-semibold hover:bg-primary-dark"
                                            >
                                                <FaCheck /> Validasi
                                            </button>
                                        )}
                                        {r.status === 'on_progress' && (
                                            <button
                                                type="button"
                                                onClick={() => setToComplete(r)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-secondary text-white text-sm rounded-lg font-semibold hover:bg-green-600"
                                                title="Isi form penyelesaian atas nama user"
                                            >
                                                <FaClipboardCheck /> Isi Form Penyelesaian
                                            </button>
                                        )}
                                        {(r.status === 'pending' || r.status === 'on_progress') && (
                                            <button
                                                type="button"
                                                onClick={() => openCancel(r)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-danger text-danger text-sm rounded-lg font-semibold hover:bg-red-50"
                                            >
                                                <FaTimes /> Cancel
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
                                        <VoucherRequestDetails request={r} showRequester />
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

            <Modal show={!!toValidate} onClose={() => setToValidate(null)} title="Validasi request voucher" maxWidth="md">
                {toValidate && (
                    <form onSubmit={submitValidate} className="space-y-4">
                        <p className="text-sm text-gray-700">
                            {toValidate.user.name} · {toValidate.type_label} · {toValidate.department.code} · {formatDateOnly(toValidate.usage_date)}
                            {toValidate.type === 'physical' && <> · {toValidate.quantity} lembar</>}
                            {toValidate.type === 'electric' && toValidate.amount !== null && <> · {formatRupiah(toValidate.amount)}</>}. Status
                            akan menjadi On Progress.
                        </p>
                        {!needsSerial ? (
                            <p className="rounded-lg bg-gray-50 border border-gray-200 px-3 py-2 text-sm text-gray-800 break-words">
                                {voucherNumberLabel(toValidate.type)}:{' '}
                                {voucherNumbers(toValidate) ? <span className="font-semibold">{voucherNumbers(toValidate)}</span> : 'dibuat otomatis saat divalidasi'}
                                {toValidate.type === 'physical' && (
                                    <span className="block text-xs text-gray-500 mt-0.5">
                                        Dipilih user. Serahkan {toValidate.quantity > 1 ? `${toValidate.quantity} lembar voucher` : 'lembar voucher'} dengan nomor ini.
                                    </span>
                                )}
                            </p>
                        ) : serialOptions.length > 0 ? (
                            <div>
                                <label htmlFor="serial_number" className="block font-semibold text-gray-700 mb-1">
                                    Nomor seri <span className="text-danger">*</span>
                                </label>
                                <select
                                    id="serial_number"
                                    value={validateForm.data.serial_number}
                                    onChange={(e) => validateForm.setData('serial_number', e.target.value)}
                                    autoFocus
                                    className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                        validateForm.errors.serial_number ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                    required
                                >
                                    {!serialOptions.includes(validateForm.data.serial_number) && <option value="">-- Pilih nomor seri --</option>}
                                    {serialOptions.map((n) => (
                                        <option key={n} value={n}>
                                            {n}
                                        </option>
                                    ))}
                                </select>
                                <p className="text-xs text-gray-500 mt-1">
                                    {serialOptions.length} nomor tersedia untuk {toValidate.department.code}. Pilih sesuai nomor di lembar yang diserahkan.
                                </p>
                            </div>
                        ) : (
                            <p className="rounded-lg bg-orange-50 border border-orange-200 px-3 py-2 text-sm text-gray-800">
                                Belum ada nomor seri yang tersedia untuk request ini.{' '}
                                {isAdmin ? 'Tambahkan dulu di menu Periode & Kuota.' : 'Minta Admin menambahkannya di menu Periode & Kuota.'}
                            </p>
                        )}
                        {validateForm.errors.serial_number && <p className="text-red-500 text-sm">{validateForm.errors.serial_number}</p>}
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setToValidate(null)} className="px-4 py-2 border border-gray-300 rounded-lg font-semibold">
                                Kembali
                            </button>
                            <button
                                type="submit"
                                disabled={validateForm.processing || (needsSerial && serialOptions.length === 0)}
                                className="px-4 py-2 bg-secondary text-white rounded-lg font-semibold hover:bg-green-600 disabled:opacity-60"
                            >
                                Ya, Validasi
                            </button>
                        </div>
                    </form>
                )}
            </Modal>

            <Modal show={!!toCancel} onClose={() => setToCancel(null)} title="Cancel request voucher" maxWidth="md">
                {toCancel && (
                    <form onSubmit={submitCancel} className="space-y-4">
                        <p className="text-sm text-gray-700">
                            {toCancel.user.name} · {toCancel.type_label} · {toCancel.department.code} · {formatDateOnly(toCancel.usage_date)}.{' '}
                            {toCancel.type === 'electric' ? 'Budget' : 'Kuota'} akan dikembalikan ke departemen.
                        </p>
                        <div>
                            <label className="block font-semibold text-gray-700 mb-1">
                                Alasan <span className="text-danger">*</span>
                            </label>
                            <textarea
                                value={cancelForm.data.cancel_reason}
                                onChange={(e) => cancelForm.setData('cancel_reason', e.target.value)}
                                rows={3}
                                maxLength={500}
                                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                    cancelForm.errors.cancel_reason ? 'border-red-500' : 'border-gray-300'
                                }`}
                                placeholder="Contoh: Perjalanan dibatalkan"
                                required
                            />
                            {cancelForm.errors.cancel_reason && <p className="text-red-500 text-sm mt-1">{cancelForm.errors.cancel_reason}</p>}
                        </div>
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setToCancel(null)} className="px-4 py-2 border border-gray-300 rounded-lg font-semibold">
                                Kembali
                            </button>
                            <button
                                type="submit"
                                disabled={cancelForm.processing}
                                className="px-4 py-2 bg-danger text-white rounded-lg font-semibold hover:bg-red-600 disabled:opacity-60"
                            >
                                Cancel Request
                            </button>
                        </div>
                    </form>
                )}
            </Modal>

            <CompleteVoucherModal
                request={toComplete}
                onClose={() => setToComplete(null)}
                onBehalf={!!toComplete && toComplete.user.id !== auth.user.id}
            />
        </ManagerLayout>
    );
}
