import AdminLayout from '@/Layouts/AdminLayout';
import Modal from '@/Components/Modal';
import ConfirmDialog from '@/Components/ConfirmDialog';
import { Department, PageProps, VoucherQuotaUsage } from '@/types';
import { formatDateOnly } from '@/utils/voucher';
import { router, useForm } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import { FaEdit, FaPlus, FaTrash } from 'react-icons/fa';

type Phase = 'active' | 'upcoming' | 'ended';

interface PeriodRow {
    id: number;
    name: string;
    start_date: string;
    end_date: string;
    phase: Phase;
    total_quota: number;
    total_used: number;
    has_requests: boolean;
    quotas: VoucherQuotaUsage[];
}

interface PeriodsProps extends PageProps {
    periods: PeriodRow[];
    departments: Department[];
}

interface QuotaInput {
    department_id: number;
    quota: string;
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
    const [fillAll, setFillAll] = useState('');

    const form = useForm<{ name: string; start_date: string; end_date: string; quotas: QuotaInput[] }>({
        name: '',
        start_date: '',
        end_date: '',
        quotas: [],
    });

    /** Baris kuota di form: semua departemen aktif + departemen yang sudah punya kuota di periode ini. */
    const formDepartments = (period: PeriodRow | null) =>
        departments.filter((d) => d.is_active || period?.quotas.some((q) => q.department_id === d.id));

    const usageOf = (departmentId: number) => editing?.quotas.find((q) => q.department_id === departmentId);

    const openNew = () => {
        setEditing(null);
        setFillAll('');
        form.clearErrors();
        form.setData({
            name: '',
            start_date: '',
            end_date: '',
            quotas: formDepartments(null).map((d) => ({ department_id: d.id, quota: '0' })),
        });
        setShowModal(true);
    };

    const openEdit = (period: PeriodRow) => {
        setEditing(period);
        setFillAll('');
        form.clearErrors();
        form.setData({
            name: period.name,
            start_date: period.start_date,
            end_date: period.end_date,
            quotas: formDepartments(period).map((d) => ({
                department_id: d.id,
                quota: String(period.quotas.find((q) => q.department_id === d.id)?.quota ?? 0),
            })),
        });
        setShowModal(true);
    };

    const setQuota = (index: number, value: string) => {
        form.setData(
            'quotas',
            form.data.quotas.map((q, i) => (i === index ? { ...q, quota: value } : q)),
        );
    };

    const applyFillAll = () => {
        if (fillAll === '' || Number(fillAll) < 0) return;
        form.setData(
            'quotas',
            form.data.quotas.map((q) => ({ ...q, quota: String(Math.max(Number(fillAll), usageOf(q.department_id)?.used ?? 0)) })),
        );
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const opts = {
            preserveScroll: true,
            onSuccess: () => setShowModal(false),
        };
        if (editing) {
            form.put(`/admin/voucher-periods/${editing.id}`, opts);
        } else {
            form.post('/admin/voucher-periods', opts);
        }
    };

    const departmentById = (id: number) => departments.find((d) => d.id === id);
    const totalInForm = form.data.quotas.reduce((sum, q) => sum + (Number(q.quota) || 0), 0);
    const errors = form.errors as Record<string, string>;

    return (
        <AdminLayout>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 md:mb-6 pb-3 md:pb-4 border-b-2 border-gray-200">
                <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-primary">Periode & Kuota Voucher</h2>
                    <p className="text-sm text-gray-600 mt-1">
                        Buat periode lalu isi kuota tiap departemen. Periode tidak boleh tumpang tindih; sisa kuota hangus di akhir periode.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={openNew}
                    className="inline-flex items-center gap-2 px-4 md:px-6 py-2 md:py-3 bg-secondary text-white rounded-lg font-semibold hover:bg-green-600 shadow-md w-full sm:w-auto justify-center"
                >
                    <FaPlus /> Buat Periode
                </button>
            </div>

            {periods.length === 0 ? (
                <div className="bg-white rounded-xl shadow-custom p-10 text-center text-gray-500">
                    Belum ada periode voucher. Klik <span className="font-semibold">Buat Periode</span> untuk membagikan kuota ke departemen.
                </div>
            ) : (
                <div className="space-y-4">
                    {periods.map((p) => (
                        <div key={p.id} className="bg-white rounded-xl shadow-custom overflow-hidden">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 md:p-5 border-b border-gray-100">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="text-lg font-bold text-gray-900">{p.name}</h3>
                                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${PHASE_STYLE[p.phase]}`}>
                                            {PHASE_LABEL[p.phase]}
                                        </span>
                                    </div>
                                    <p className="text-sm text-gray-600">
                                        {formatDateOnly(p.start_date)} – {formatDateOnly(p.end_date)} · Terpakai {p.total_used} dari {p.total_quota} voucher
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => openEdit(p)}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white text-sm rounded-lg font-semibold hover:bg-primary-dark"
                                    >
                                        <FaEdit /> Edit / Tambah Kuota
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setToDelete(p)}
                                        disabled={p.has_requests}
                                        title={p.has_requests ? 'Sudah ada request voucher di periode ini' : 'Hapus periode'}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-danger text-danger text-sm rounded-lg font-semibold hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        <FaTrash />
                                    </button>
                                </div>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm min-w-[560px]">
                                    <thead className="bg-gray-50 text-gray-600">
                                        <tr>
                                            <th className="px-4 py-2 text-left font-semibold">Departemen</th>
                                            <th className="px-4 py-2 text-right font-semibold whitespace-nowrap">Kuota</th>
                                            <th className="px-4 py-2 text-right font-semibold whitespace-nowrap">Pending</th>
                                            <th className="px-4 py-2 text-right font-semibold whitespace-nowrap">On Progress</th>
                                            <th className="px-4 py-2 text-right font-semibold whitespace-nowrap">Done</th>
                                            <th className="px-4 py-2 text-right font-semibold whitespace-nowrap">Sisa</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {p.quotas.map((q) => (
                                            <tr key={q.department_id} className="border-t border-gray-100">
                                                <td className="px-4 py-2">
                                                    <span className="font-semibold">{q.code}</span>
                                                    <span className="text-gray-500"> · {q.name}</span>
                                                </td>
                                                <td className="px-4 py-2 text-right tabular-nums">{q.quota}</td>
                                                <td className="px-4 py-2 text-right tabular-nums">{q.pending}</td>
                                                <td className="px-4 py-2 text-right tabular-nums">{q.on_progress}</td>
                                                <td className="px-4 py-2 text-right tabular-nums">{q.done}</td>
                                                <td className="px-4 py-2 text-right tabular-nums font-semibold">{q.remaining}</td>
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
                maxWidth="xl"
            >
                <form onSubmit={submit} className="space-y-4">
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

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                        </div>
                        <div>
                            <label className="block font-semibold text-gray-700 mb-1">
                                Tanggal selesai <span className="text-danger">*</span>
                            </label>
                            <input
                                type="date"
                                min={form.data.start_date || undefined}
                                value={form.data.end_date}
                                onChange={(e) => form.setData('end_date', e.target.value)}
                                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                    errors.end_date ? 'border-red-500' : 'border-gray-300'
                                }`}
                                required
                            />
                        </div>
                    </div>
                    {(errors.start_date || errors.end_date) && (
                        <p className="text-red-500 text-sm -mt-2">{errors.start_date || errors.end_date}</p>
                    )}

                    <div>
                        <div className="flex flex-wrap items-end justify-between gap-2 mb-2">
                            <div>
                                <p className="font-semibold text-gray-700">Kuota per departemen</p>
                                <p className="text-xs text-gray-500">Isi 0 untuk departemen yang tidak mendapat voucher.</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <input
                                    type="number"
                                    min={0}
                                    value={fillAll}
                                    onChange={(e) => setFillAll(e.target.value)}
                                    className="w-20 px-2 py-1.5 border border-gray-300 rounded-lg text-sm"
                                    placeholder="10"
                                    aria-label="Isi semua kuota dengan"
                                />
                                <button
                                    type="button"
                                    onClick={applyFillAll}
                                    className="px-3 py-1.5 text-sm border border-primary text-primary rounded-lg font-semibold hover:bg-blue-50"
                                >
                                    Isi semua
                                </button>
                            </div>
                        </div>
                        <div className="border border-gray-200 rounded-lg divide-y divide-gray-100 max-h-72 overflow-y-auto">
                            {form.data.quotas.map((q, i) => {
                                const dept = departmentById(q.department_id);
                                const usage = usageOf(q.department_id);
                                const error = errors[`quotas.${i}.quota`];

                                return (
                                    <div key={q.department_id} className="px-3 py-2">
                                        <div className="flex items-center gap-3">
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm">
                                                    <span className="font-semibold">{dept?.code}</span>
                                                    <span className="text-gray-500"> · {dept?.name}</span>
                                                    {dept && !dept.is_active && <span className="text-xs text-gray-500"> (nonaktif)</span>}
                                                </p>
                                                {usage && usage.used > 0 && (
                                                    <p className="text-xs text-gray-500">Sudah terpakai {usage.used}, kuota minimal {usage.used}</p>
                                                )}
                                            </div>
                                            <input
                                                type="number"
                                                min={usage?.used ?? 0}
                                                step={1}
                                                value={q.quota}
                                                onChange={(e) => setQuota(i, e.target.value)}
                                                className={`w-24 px-2 py-1.5 border rounded-lg text-right tabular-nums ${error ? 'border-red-500' : 'border-gray-300'}`}
                                                aria-label={`Kuota ${dept?.code}`}
                                                required
                                            />
                                        </div>
                                        {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
                                    </div>
                                );
                            })}
                        </div>
                        <p className="text-sm text-gray-600 mt-2">
                            Total: <span className="font-semibold tabular-nums">{totalInForm}</span> voucher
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
                            {editing ? 'Simpan Perubahan' : 'Buat & Bagikan Kuota'}
                        </button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                show={!!toDelete}
                title="Hapus periode?"
                message={toDelete ? `Periode "${toDelete.name}" beserta kuotanya akan dihapus.` : ''}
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
