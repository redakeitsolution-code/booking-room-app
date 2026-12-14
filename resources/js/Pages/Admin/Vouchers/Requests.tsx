import ManagerLayout from '@/Layouts/ManagerLayout';
import Modal from '@/Components/Modal';
import ConfirmDialog from '@/Components/ConfirmDialog';
import Pagination from '@/Components/Pagination';
import CompleteVoucherModal from '@/Components/Voucher/CompleteVoucherModal';
import VoucherRequestDetails from '@/Components/Voucher/VoucherRequestDetails';
import VoucherStatusBadge from '@/Components/Voucher/VoucherStatusBadge';
import { PageProps, Paginated, VoucherRequestRow, VoucherStatus } from '@/types';
import { formatDateRange, VOUCHER_STATUS_LABELS, VOUCHER_STATUSES } from '@/utils/voucher';
import { router, useForm, usePage } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import { FaCheck, FaChevronDown, FaChevronUp, FaClipboardCheck, FaSearch, FaTimes } from 'react-icons/fa';

type StatusFilter = 'all' | VoucherStatus;

interface Filters {
    status: StatusFilter;
    period_id: string;
    department_id: string;
    search: string;
}

interface RequestsProps extends PageProps {
    requests: Paginated<VoucherRequestRow>;
    filters: Filters;
    statusCounts: Record<StatusFilter, number>;
    periods: { id: number; name: string }[];
    departments: { id: number; code: string; name: string }[];
}

export default function VoucherRequests({ requests, filters, statusCounts, periods = [], departments = [] }: RequestsProps) {
    const { auth } = usePage<RequestsProps>().props;
    const isAdmin = auth.user.role === 'admin';
    const rows = requests?.data ?? [];

    const [searchTerm, setSearchTerm] = useState(filters.search);
    const [expanded, setExpanded] = useState<number | null>(null);
    const [toValidate, setToValidate] = useState<VoucherRequestRow | null>(null);
    const [toCancel, setToCancel] = useState<VoucherRequestRow | null>(null);
    const [toComplete, setToComplete] = useState<VoucherRequestRow | null>(null);

    const cancelForm = useForm({ cancel_reason: '' });

    const applyFilters = (overrides: Partial<Filters> = {}) => {
        router.get(
            '/admin/voucher-requests',
            { ...filters, search: searchTerm, ...overrides },
            { preserveState: true, preserveScroll: true, replace: true },
        );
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
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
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
                            placeholder="Cari nama / personal number, Enter"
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
                                            <span className="font-semibold text-gray-900">{r.user.name}</span>
                                            {r.user.personal_number && <span className="text-sm text-gray-500">{r.user.personal_number}</span>}
                                        </div>
                                        <p className="text-sm text-gray-700">
                                            <span className="font-semibold">{r.department.code}</span> · {r.period.name} ·{' '}
                                            {formatDateRange(r.date_from, r.date_to)}
                                        </p>
                                        <p className="text-sm text-gray-600">
                                            {r.location_from} → {r.location_to}
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {r.status === 'pending' && (
                                            <button
                                                type="button"
                                                onClick={() => setToValidate(r)}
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

            <ConfirmDialog
                show={!!toValidate}
                title="Validasi request voucher?"
                message={
                    toValidate
                        ? `${toValidate.user.name} · ${toValidate.department.code} · ${formatDateRange(toValidate.date_from, toValidate.date_to)}. Status akan menjadi On Progress.`
                        : ''
                }
                confirmText="Ya, Validasi"
                type="success"
                onConfirm={() => {
                    if (toValidate) {
                        router.post(`/admin/voucher-requests/${toValidate.id}/validate`, {}, {
                            preserveScroll: true,
                            onFinish: () => setToValidate(null),
                        });
                    }
                }}
                onCancel={() => setToValidate(null)}
            />

            <Modal show={!!toCancel} onClose={() => setToCancel(null)} title="Cancel request voucher" maxWidth="md">
                {toCancel && (
                    <form onSubmit={submitCancel} className="space-y-4">
                        <p className="text-sm text-gray-700">
                            {toCancel.user.name} · {toCancel.department.code} · {formatDateRange(toCancel.date_from, toCancel.date_to)}. Kuota akan
                            dikembalikan ke departemen.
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
