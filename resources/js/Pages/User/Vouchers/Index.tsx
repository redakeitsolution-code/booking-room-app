import UserLayout from '@/Layouts/UserLayout';
import Modal from '@/Components/Modal';
import ConfirmDialog from '@/Components/ConfirmDialog';
import Pagination from '@/Components/Pagination';
import CompleteVoucherModal from '@/Components/Voucher/CompleteVoucherModal';
import VoucherRequestDetails from '@/Components/Voucher/VoucherRequestDetails';
import VoucherStatusBadge from '@/Components/Voucher/VoucherStatusBadge';
import { PageProps, Paginated, VoucherPeriodSummary, VoucherRequestRow } from '@/types';
import { formatDateOnly, formatDateRange } from '@/utils/voucher';
import { router, useForm } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import { FaChevronDown, FaChevronUp, FaClipboardCheck, FaPlus, FaTicketAlt, FaTimes } from 'react-icons/fa';

interface DepartmentOption {
    department_id: number;
    code: string;
    name: string;
    quota: number;
    used: number;
    remaining: number;
    already_requested: boolean;
}

interface VouchersIndexProps extends PageProps {
    activePeriod: VoucherPeriodSummary | null;
    departmentOptions: DepartmentOption[];
    requests: Paginated<VoucherRequestRow>;
}

const todayIso = () => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

export default function VouchersIndex({ activePeriod, departmentOptions = [], requests }: VouchersIndexProps) {
    const rows = requests?.data ?? [];
    const [showRequestModal, setShowRequestModal] = useState(false);
    const [toCancel, setToCancel] = useState<VoucherRequestRow | null>(null);
    const [toComplete, setToComplete] = useState<VoucherRequestRow | null>(null);
    const [expanded, setExpanded] = useState<number | null>(null);

    const form = useForm({
        department_id: '',
        date_from: '',
        date_to: '',
        location_from: '',
        location_to: '',
    });

    const selectable = departmentOptions.filter((d) => d.remaining > 0 && !d.already_requested);

    const openRequestModal = () => {
        form.reset();
        form.clearErrors();
        setShowRequestModal(true);
    };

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

    const optionLabel = (d: DepartmentOption) => {
        const base = `${d.code} – ${d.name}`;
        if (d.already_requested) return `${base} (sudah Anda ajukan)`;
        if (d.remaining <= 0) return `${base} (kuota habis)`;
        return `${base} (sisa ${d.remaining} dari ${d.quota})`;
    };

    return (
        <UserLayout>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 md:mb-6 pb-3 md:pb-4 border-b-2 border-gray-200">
                <h2 className="text-2xl md:text-3xl font-bold text-primary">Voucher Saya</h2>
                <button
                    type="button"
                    onClick={openRequestModal}
                    disabled={!activePeriod || selectable.length === 0}
                    className="inline-flex items-center gap-2 px-4 md:px-6 py-2 md:py-3 bg-secondary text-white rounded-lg font-semibold hover:bg-green-600 shadow-md disabled:opacity-50 disabled:cursor-not-allowed w-full sm:w-auto justify-center"
                >
                    <FaPlus /> Request Voucher
                </button>
            </div>

            {/* Periode aktif & sisa kuota */}
            <div className="bg-white rounded-xl shadow-custom p-4 md:p-5 mb-4 md:mb-6">
                {activePeriod ? (
                    <>
                        <div className="flex items-center gap-2 mb-3">
                            <FaTicketAlt className="text-primary" />
                            <p className="font-semibold text-gray-800">
                                Periode {activePeriod.name}
                                <span className="font-normal text-gray-500">
                                    {' '}
                                    · {formatDateOnly(activePeriod.start_date)} – {formatDateOnly(activePeriod.end_date)}
                                </span>
                            </p>
                        </div>
                        {departmentOptions.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                                {departmentOptions.map((d) => (
                                    <span
                                        key={d.department_id}
                                        title={d.name}
                                        className={`px-3 py-1 rounded-full text-sm border ${
                                            d.remaining > 0 ? 'border-blue-200 bg-blue-50 text-gray-800' : 'border-gray-200 bg-gray-100 text-gray-500'
                                        }`}
                                    >
                                        <span className="font-semibold">{d.code}</span> · sisa {d.remaining}/{d.quota}
                                        {d.already_requested && <span className="text-secondary font-semibold"> · sudah diajukan</span>}
                                    </span>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-gray-600">Belum ada departemen yang mendapat kuota di periode ini.</p>
                        )}
                        <p className="text-xs text-gray-500 mt-3">Tiap user hanya bisa mengajukan 1 voucher per departemen dalam satu periode.</p>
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
                                            <span className="font-semibold text-gray-900">{r.department.code}</span>
                                            <span className="text-sm text-gray-500">· {r.period.name}</span>
                                        </div>
                                        <p className="text-sm text-gray-700">
                                            {formatDateRange(r.date_from, r.date_to)} · {r.location_from} → {r.location_to}
                                        </p>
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
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1">
                            Departemen <span className="text-danger">*</span>
                        </label>
                        <select
                            value={form.data.department_id}
                            onChange={(e) => form.setData('department_id', e.target.value)}
                            className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                form.errors.department_id ? 'border-red-500' : 'border-gray-300'
                            }`}
                            required
                        >
                            <option value="">-- Pilih Departemen --</option>
                            {departmentOptions.map((d) => (
                                <option
                                    key={d.department_id}
                                    value={d.department_id}
                                    disabled={d.remaining <= 0 || d.already_requested}
                                >
                                    {optionLabel(d)}
                                </option>
                            ))}
                        </select>
                        {form.errors.department_id && <p className="text-red-500 text-sm mt-1">{form.errors.department_id}</p>}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block font-semibold text-gray-700 mb-1">
                                Date From <span className="text-danger">*</span>
                            </label>
                            <input
                                type="date"
                                min={todayIso()}
                                value={form.data.date_from}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    form.setData((data) => ({
                                        ...data,
                                        date_from: value,
                                        date_to: data.date_to && data.date_to < value ? value : data.date_to,
                                    }));
                                }}
                                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                    form.errors.date_from ? 'border-red-500' : 'border-gray-300'
                                }`}
                                required
                            />
                            {form.errors.date_from && <p className="text-red-500 text-sm mt-1">{form.errors.date_from}</p>}
                        </div>
                        <div>
                            <label className="block font-semibold text-gray-700 mb-1">
                                Date To <span className="text-danger">*</span>
                            </label>
                            <input
                                type="date"
                                min={form.data.date_from || todayIso()}
                                value={form.data.date_to}
                                onChange={(e) => form.setData('date_to', e.target.value)}
                                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                    form.errors.date_to ? 'border-red-500' : 'border-gray-300'
                                }`}
                                required
                            />
                            {form.errors.date_to && <p className="text-red-500 text-sm mt-1">{form.errors.date_to}</p>}
                        </div>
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
                                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                    form.errors.location_from ? 'border-red-500' : 'border-gray-300'
                                }`}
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
                                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                    form.errors.location_to ? 'border-red-500' : 'border-gray-300'
                                }`}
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
                            disabled={form.processing}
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
                        ? `Request ke ${toCancel.department.code} (${formatDateRange(toCancel.date_from, toCancel.date_to)}) akan dibatalkan dan kuotanya dikembalikan.`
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
