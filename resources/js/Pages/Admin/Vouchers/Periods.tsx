import AdminLayout from '@/Layouts/AdminLayout';
import Collapse from '@/Components/Collapse';
import Modal from '@/Components/Modal';
import ConfirmDialog from '@/Components/ConfirmDialog';
import SerialNumbersInput from '@/Components/Voucher/SerialNumbersInput';
import { Department, PageProps, VoucherQuotaUsage } from '@/types';
import { formatPeriodRange, formatRupiah, SerialRow, serialRow, serialValues } from '@/utils/voucher';
import { router, useForm } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import { FaChevronDown, FaEdit, FaExclamationTriangle, FaPlus, FaTrash } from 'react-icons/fa';

type Phase = 'active' | 'upcoming' | 'ended';

interface PeriodRow {
    id: number;
    name: string;
    start_date: string;
    /** Sehari sebelum periode berikutnya; null = masih berjalan. */
    end_date: string | null;
    phase: Phase;
    total_quota: number;
    total_used: number;
    total_electric_budget: number;
    total_electric_used: number;
    has_requests: boolean;
    quotas: VoucherQuotaUsage[];
}

interface PeriodsProps extends PageProps {
    periods: PeriodRow[];
    departments: Department[];
}

/** Isian jatah satu departemen. */
interface QuotaInput {
    department_id: number;
    /** Nomor seri voucher Fisik, satu baris per lembar. */
    serials: SerialRow[];
    /** Budget Elektrik (Rupiah); kosong = tidak mendapat voucher Elektrik. */
    electric_budget: string;
}

const PHASE_LABEL: Record<Phase, string> = { active: 'Aktif', upcoming: 'Akan datang', ended: 'Selesai' };
const PHASE_STYLE: Record<Phase, string> = {
    active: 'bg-green-100 text-secondary',
    upcoming: 'bg-blue-100 text-primary',
    ended: 'bg-gray-200 text-gray-600',
};

export default function VoucherPeriods({ periods = [], departments = [] }: PeriodsProps) {
    const [showModal, setShowModal] = useState(false);
    const [editing, setEditing] = useState<PeriodRow | null>(null);
    const [toDelete, setToDelete] = useState<PeriodRow | null>(null);
    const [openDepartment, setOpenDepartment] = useState<number | null>(null);

    const form = useForm<{ name: string; start_date: string; quotas: QuotaInput[] }>({
        name: '',
        start_date: '',
        quotas: [],
    });

    /** Baris di form: semua departemen aktif + departemen yang sudah punya jatah di periode ini. */
    const formDepartments = (period: PeriodRow | null) =>
        departments.filter((d) => d.is_active || period?.quotas.some((q) => q.department_id === d.id));

    const usageOf = (departmentId: number) => editing?.quotas.find((q) => q.department_id === departmentId);

    const openForm = (period: PeriodRow | null) => {
        const rows = formDepartments(period);
        setEditing(period);
        setOpenDepartment(rows[0]?.id ?? null);
        form.clearErrors();
        form.setData({
            name: period?.name ?? '',
            start_date: period?.start_date ?? '',
            quotas: rows.map((d) => {
                const usage = period?.quotas.find((q) => q.department_id === d.id);

                return {
                    department_id: d.id,
                    serials: (usage?.serials ?? []).map((n) => serialRow(n, usage?.used_serials.includes(n))),
                    electric_budget: usage?.electric_budget ? String(usage.electric_budget) : '',
                };
            }),
        });
        setShowModal(true);
    };

    const setQuota = (index: number, values: Partial<QuotaInput>) => {
        form.setData(
            'quotas',
            form.data.quotas.map((q, i) => (i === index ? { ...q, ...values } : q)),
        );
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            quotas: data.quotas.map((q) => ({
                department_id: q.department_id,
                numbers: serialValues(q.serials),
                electric_budget: q.electric_budget,
            })),
        }));
        const opts = {
            preserveScroll: true,
            onSuccess: () => setShowModal(false),
            // Buka departemen pertama yang bermasalah supaya pesannya langsung terlihat.
            onError: (errs: Record<string, string>) => {
                const index = form.data.quotas.findIndex((_, i) => quotaError(errs, i));
                if (index >= 0) setOpenDepartment(form.data.quotas[index].department_id);
            },
        };
        if (editing) {
            form.put(`/admin/voucher-periods/${editing.id}`, opts);
        } else {
            form.post('/admin/voucher-periods', opts);
        }
    };

    const departmentById = (id: number) => departments.find((d) => d.id === id);
    const sheets = form.data.quotas.map((q) => serialValues(q.serials).length);
    const totalQuota = sheets.reduce((sum, n) => sum + n, 0);
    const totalBudget = form.data.quotas.reduce((sum, q) => sum + Number(q.electric_budget), 0);
    const errors = form.errors as Record<string, string>;

    return (
        <AdminLayout>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 md:mb-6 pb-3 md:pb-4 border-b-2 border-gray-200">
                <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-primary">Periode & Kuota Voucher</h2>
                    <p className="text-sm text-gray-600 mt-1">
                        Periode berlaku sejak tanggal mulai sampai periode berikutnya dimulai. Tiap departemen mendapat nomor seri voucher Fisik dan
                        budget Elektrik; sisa jatah hangus saat periode berganti.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => openForm(null)}
                    className="inline-flex items-center gap-2 px-4 md:px-6 py-2 md:py-3 bg-secondary text-white rounded-lg font-semibold hover:bg-green-600 shadow-md w-full sm:w-auto justify-center shrink-0"
                >
                    <FaPlus /> Buat Periode
                </button>
            </div>

            {periods.length === 0 ? (
                <div className="bg-white rounded-xl shadow-custom p-10 text-center text-gray-500">
                    Belum ada periode voucher. Klik <span className="font-semibold">Buat Periode</span> untuk membagikan jatah voucher ke departemen.
                </div>
            ) : (
                <div className="space-y-4">
                    {periods.map((p) => (
                        <div key={p.id} className="bg-white rounded-xl shadow-custom overflow-hidden">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 md:p-5 border-b border-gray-100">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="text-lg font-bold text-gray-900">{p.name}</h3>
                                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${PHASE_STYLE[p.phase]}`}>{PHASE_LABEL[p.phase]}</span>
                                    </div>
                                    <p className="text-sm text-gray-600">{formatPeriodRange(p.start_date, p.end_date)}</p>
                                    <p className="text-sm text-gray-600">
                                        Fisik terpakai {p.total_used} dari {p.total_quota} lembar · Elektrik terpakai {formatRupiah(p.total_electric_used)} dari{' '}
                                        {formatRupiah(p.total_electric_budget)}
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => openForm(p)}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white text-sm rounded-lg font-semibold hover:bg-primary-dark"
                                    >
                                        <FaEdit /> Edit Nomor Seri & Budget
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setToDelete(p)}
                                        disabled={p.has_requests}
                                        title={p.has_requests ? 'Sudah ada request voucher di periode ini' : 'Hapus periode'}
                                        aria-label="Hapus periode"
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-danger text-danger text-sm rounded-lg font-semibold hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        <FaTrash />
                                    </button>
                                </div>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm min-w-[760px]">
                                    <thead className="bg-gray-50 text-gray-600">
                                        <tr>
                                            <th className="px-4 py-2 text-left font-semibold" rowSpan={2}>
                                                Departemen
                                            </th>
                                            <th className="px-4 pt-2 text-center font-semibold border-l border-gray-200" colSpan={3}>
                                                Fisik (lembar)
                                            </th>
                                            <th className="px-4 pt-2 text-center font-semibold border-l border-gray-200" colSpan={3}>
                                                Elektrik (Rupiah)
                                            </th>
                                        </tr>
                                        <tr className="text-xs">
                                            <th className="px-4 pb-2 text-right font-semibold border-l border-gray-200">Kuota</th>
                                            <th className="px-4 pb-2 text-right font-semibold">Terpakai</th>
                                            <th className="px-4 pb-2 text-right font-semibold">Sisa</th>
                                            <th className="px-4 pb-2 text-right font-semibold border-l border-gray-200">Budget</th>
                                            <th className="px-4 pb-2 text-right font-semibold">Terpakai</th>
                                            <th className="px-4 pb-2 text-right font-semibold">Sisa</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {p.quotas.map((q) => (
                                            <tr key={q.department_id} className="border-t border-gray-100">
                                                <td className="px-4 py-2">
                                                    <span className="font-semibold">{q.code}</span>
                                                    <span className="text-gray-500"> · {q.name}</span>
                                                    <MissingSerials usage={q} />
                                                </td>
                                                <td className="px-4 py-2 text-right tabular-nums border-l border-gray-100">{q.quota}</td>
                                                <td className="px-4 py-2 text-right tabular-nums" title={`Pending ${q.pending} · On Progress ${q.on_progress} · Done ${q.done}`}>
                                                    {q.used}
                                                </td>
                                                <td className="px-4 py-2 text-right tabular-nums font-semibold">{q.remaining}</td>
                                                <td className="px-4 py-2 text-right tabular-nums whitespace-nowrap border-l border-gray-100">{formatRupiah(q.electric_budget)}</td>
                                                <td className="px-4 py-2 text-right tabular-nums whitespace-nowrap" title={`${q.electric_count} request`}>
                                                    {formatRupiah(q.electric_used)}
                                                </td>
                                                <td className="px-4 py-2 text-right tabular-nums whitespace-nowrap font-semibold">{formatRupiah(q.electric_remaining)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <Modal
                show={showModal}
                onClose={() => setShowModal(false)}
                title={editing ? `Edit periode: ${editing.name}` : 'Buat periode voucher'}
                maxWidth="2xl"
                position="top"
            >
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block font-semibold text-gray-700 mb-1">
                                Nama periode <span className="text-danger">*</span>
                            </label>
                            <input
                                type="text"
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                    errors.name ? 'border-red-500' : 'border-gray-300'
                                }`}
                                placeholder="Contoh: Januari 2027"
                                maxLength={100}
                                required
                            />
                            {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
                        </div>
                        <div>
                            <label className="block font-semibold text-gray-700 mb-1">
                                Tanggal mulai <span className="text-danger">*</span>
                            </label>
                            <input
                                type="date"
                                value={form.data.start_date}
                                onChange={(e) => form.setData('start_date', e.target.value)}
                                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                    errors.start_date ? 'border-red-500' : 'border-gray-300'
                                }`}
                                required
                            />
                            <p className="text-xs text-gray-500 mt-1">Berlaku sampai periode berikutnya dimulai.</p>
                            {errors.start_date && <p className="text-red-500 text-sm mt-1">{errors.start_date}</p>}
                        </div>
                    </div>

                    <div>
                        <div className="mb-2">
                            <p className="font-semibold text-gray-700">Jatah per departemen</p>
                            <p className="text-xs text-gray-500">
                                Fisik: satu baris tabel untuk satu lembar voucher (bisa ditempel dari Excel). Elektrik: cukup isi budgetnya. Kosongkan bila
                                departemen tidak mendapat jenis itu.
                            </p>
                        </div>
                        <div className="border border-gray-200 rounded-lg divide-y divide-gray-200">
                            {form.data.quotas.map((q, i) => {
                                const dept = departmentById(q.department_id);
                                const usage = usageOf(q.department_id);
                                const isOpen = openDepartment === q.department_id;
                                const error = quotaError(errors, i);

                                return (
                                    <div key={q.department_id} className="scroll-mt-24">
                                        <button
                                            type="button"
                                            onClick={() => setOpenDepartment(isOpen ? null : q.department_id)}
                                            aria-expanded={isOpen}
                                            className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors duration-300 ${
                                                isOpen ? 'bg-blue-50' : 'hover:bg-gray-50'
                                            }`}
                                        >
                                            <span className="min-w-0 text-sm">
                                                <span className="font-semibold">{dept?.code}</span>
                                                <span className="text-gray-500"> · {dept?.name}</span>
                                                {dept && !dept.is_active && <span className="text-xs text-gray-500"> (nonaktif)</span>}
                                                <span className="block text-xs text-gray-600 tabular-nums">
                                                    Fisik {sheets[i]} lembar · Elektrik {formatRupiah(Number(q.electric_budget))}
                                                </span>
                                                {error && <span className="block text-xs text-red-500">{error}</span>}
                                            </span>
                                            <FaChevronDown
                                                aria-hidden
                                                className={`shrink-0 transition duration-300 motion-reduce:transition-none ${
                                                    isOpen ? 'rotate-180 text-primary' : 'text-gray-400'
                                                }`}
                                            />
                                        </button>
                                        <Collapse show={isOpen}>
                                            <div className="px-3 pb-4 pt-3">
                                                {usage && <MissingSerials usage={usage} />}
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 mt-2">
                                                    <SerialNumbersInput
                                                        rows={q.serials}
                                                        example={`${dept?.code}-001`}
                                                        onChange={(serials) => setQuota(i, { serials })}
                                                    />
                                                    <div>
                                                        <label htmlFor={`budget-${q.department_id}`} className="block text-sm font-semibold text-gray-700 mb-1">
                                                            Budget Elektrik (Rp)
                                                        </label>
                                                        <input
                                                            id={`budget-${q.department_id}`}
                                                            type="number"
                                                            inputMode="numeric"
                                                            min={0}
                                                            value={q.electric_budget}
                                                            onChange={(e) => setQuota(i, { electric_budget: e.target.value })}
                                                            className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                                                            placeholder="Contoh: 5000000"
                                                        />
                                                        {Number(q.electric_budget) > 0 && (
                                                            <p className="text-xs text-gray-700 mt-1 tabular-nums">{formatRupiah(Number(q.electric_budget))}</p>
                                                        )}
                                                        {usage && usage.electric_used > 0 && (
                                                            <p className="text-xs text-gray-500 mt-1">
                                                                Sudah terpakai {formatRupiah(usage.electric_used)}; budget tidak boleh kurang dari itu.
                                                            </p>
                                                        )}
                                                        <p className="text-xs text-gray-500 mt-1">
                                                            Terpotong sebesar nominal yang diisi user. Nomor Request dibuat otomatis saat request diajukan.
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </Collapse>
                                    </div>
                                );
                            })}
                        </div>
                        <p className="text-sm text-gray-600 mt-2">
                            Total: <span className="font-semibold tabular-nums">{totalQuota}</span> lembar Fisik ·{' '}
                            <span className="font-semibold tabular-nums">{formatRupiah(totalBudget)}</span> Elektrik
                        </p>
                        {errors.quotas && <p className="text-red-500 text-sm mt-1">{errors.quotas}</p>}
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border border-gray-300 rounded-lg font-semibold">
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="px-4 py-2 bg-primary text-white rounded-lg font-semibold hover:bg-primary-dark disabled:opacity-60"
                        >
                            {editing ? 'Simpan Perubahan' : 'Buat & Bagikan Jatah'}
                        </button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                show={!!toDelete}
                title="Hapus periode?"
                message={toDelete ? `Periode "${toDelete.name}" beserta jatahnya akan dihapus.` : ''}
                confirmText="Ya, Hapus"
                type="danger"
                onConfirm={() => {
                    if (toDelete) {
                        router.delete(`/admin/voucher-periods/${toDelete.id}`, {
                            preserveScroll: true,
                            onFinish: () => setToDelete(null),
                        });
                    }
                }}
                onCancel={() => setToDelete(null)}
            />
        </AdminLayout>
    );
}

/** Pesan error pertama untuk departemen ke-i. */
const quotaError = (errors: Record<string, string>, index: number) =>
    Object.entries(errors).find(([key]) => key.startsWith(`quotas.${index}.`))?.[1];

/** Kuota Fisik dari sebelum ada stok nomor seri: perlu dilengkapi Admin. */
function MissingSerials({ usage }: { usage: VoucherQuotaUsage }) {
    if (usage.physical_missing <= 0) return null;

    return (
        <p className="flex items-start gap-1.5 text-xs text-amber-800 mt-0.5">
            <FaExclamationTriangle className="mt-0.5 shrink-0 text-warning" aria-hidden />
            <span>
                Belum ada nomor seri untuk {usage.physical_missing} lembar Fisik.{' '}
                {usage.serials.length === 0 && 'Voucher Fisik belum bisa diajukan user. '}
                Kuota akan mengikuti nomor yang diisi.
            </span>
        </p>
    );
}
