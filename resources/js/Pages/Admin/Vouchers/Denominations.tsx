import AdminLayout from '@/Layouts/AdminLayout';
import Modal from '@/Components/Modal';
import ConfirmDialog from '@/Components/ConfirmDialog';
import { PageProps } from '@/types';
import { formatRupiah } from '@/utils/voucher';
import { router, useForm } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import { FaEdit, FaPlus, FaTrash } from 'react-icons/fa';

interface DenominationRow {
    id: number;
    amount: number;
    is_active: boolean;
    times_used: number;
}

interface DenominationsProps extends PageProps {
    denominations: DenominationRow[];
}

/**
 * Admin: pecahan voucher Elektrik (global). User memilih salah satu pecahan
 * aktif saat request; budget departemen dipotong sebesar pecahan.
 */
export default function VoucherDenominations({ denominations = [] }: DenominationsProps) {
    const [showModal, setShowModal] = useState(false);
    const [editing, setEditing] = useState<DenominationRow | null>(null);
    const [toDelete, setToDelete] = useState<DenominationRow | null>(null);

    const form = useForm<{ amount: string; is_active: boolean }>({ amount: '', is_active: true });

    const openForm = (row: DenominationRow | null) => {
        setEditing(row);
        form.clearErrors();
        form.setData({ amount: row ? String(row.amount) : '', is_active: row?.is_active ?? true });
        setShowModal(true);
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const opts = { preserveScroll: true, onSuccess: () => setShowModal(false) };
        if (editing) {
            form.put(`/admin/voucher-denominations/${editing.id}`, opts);
        } else {
            form.post('/admin/voucher-denominations', opts);
        }
    };

    const toggleActive = (row: DenominationRow) => {
        router.put(`/admin/voucher-denominations/${row.id}`, { amount: row.amount, is_active: !row.is_active }, { preserveScroll: true });
    };

    const amountNumber = Number(form.data.amount);

    return (
        <AdminLayout>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 md:mb-6 pb-3 md:pb-4 border-b-2 border-gray-200">
                <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-primary">Pecahan Voucher Elektrik</h2>
                    <p className="text-sm text-gray-600 mt-1">
                        Pilihan nominal voucher elektrik untuk semua periode dan departemen. Mengubah atau menghapus pecahan tidak mengubah request yang
                        sudah ada.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => openForm(null)}
                    className="inline-flex items-center gap-2 px-4 md:px-6 py-2 md:py-3 bg-secondary text-white rounded-lg font-semibold hover:bg-green-600 shadow-md w-full sm:w-auto justify-center shrink-0"
                >
                    <FaPlus /> Tambah Pecahan
                </button>
            </div>

            <div className="bg-white rounded-xl shadow-custom overflow-hidden max-w-3xl">
                {denominations.length === 0 ? (
                    <p className="p-10 text-center text-gray-500">Belum ada pecahan. User belum bisa mengajukan voucher elektrik.</p>
                ) : (
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50 text-gray-600">
                            <tr>
                                <th className="px-4 py-2 text-left font-semibold w-12">No</th>
                                <th className="px-4 py-2 text-right font-semibold">Pecahan</th>
                                <th className="px-4 py-2 text-left font-semibold">Status</th>
                                <th className="px-4 py-2 text-right font-semibold whitespace-nowrap">Dipakai</th>
                                <th className="px-4 py-2 text-right font-semibold">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {denominations.map((d, i) => (
                                <tr key={d.id} className="border-t border-gray-100">
                                    <td className="px-4 py-2.5 text-gray-500 tabular-nums">{i + 1}</td>
                                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums whitespace-nowrap">{formatRupiah(d.amount)}</td>
                                    <td className="px-4 py-2.5">
                                        <button
                                            type="button"
                                            onClick={() => toggleActive(d)}
                                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                                d.is_active ? 'bg-green-100 text-secondary' : 'bg-gray-200 text-gray-600'
                                            }`}
                                            title={d.is_active ? 'Klik untuk menonaktifkan' : 'Klik untuk mengaktifkan'}
                                        >
                                            {d.is_active ? 'Aktif' : 'Nonaktif'}
                                        </button>
                                    </td>
                                    <td className="px-4 py-2.5 text-right tabular-nums">{d.times_used} request</td>
                                    <td className="px-4 py-2.5">
                                        <div className="flex justify-end gap-2">
                                            <button
                                                type="button"
                                                onClick={() => openForm(d)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white text-xs rounded-lg font-semibold hover:bg-primary-dark"
                                            >
                                                <FaEdit /> Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setToDelete(d)}
                                                aria-label={`Hapus pecahan ${formatRupiah(d.amount)}`}
                                                className="inline-flex items-center px-3 py-1.5 border border-danger text-danger text-xs rounded-lg font-semibold hover:bg-red-50"
                                            >
                                                <FaTrash />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            <Modal show={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit pecahan' : 'Tambah pecahan'} maxWidth="md">
                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1">
                            Nilai pecahan (Rp) <span className="text-danger">*</span>
                        </label>
                        <input
                            type="number"
                            inputMode="numeric"
                            min={1000}
                            step={1000}
                            value={form.data.amount}
                            onChange={(e) => form.setData('amount', e.target.value)}
                            className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
                                form.errors.amount ? 'border-red-500' : 'border-gray-300'
                            }`}
                            placeholder="Contoh: 100000"
                            required
                        />
                        {amountNumber > 0 && <p className="text-xs text-gray-500 mt-1">{formatRupiah(amountNumber)}</p>}
                        {form.errors.amount && <p className="text-red-500 text-sm mt-1">{form.errors.amount}</p>}
                    </div>
                    <label className="flex items-center gap-2 text-sm text-gray-700">
                        <input type="checkbox" checked={form.data.is_active} onChange={(e) => form.setData('is_active', e.target.checked)} />
                        Aktif (bisa dipilih user)
                    </label>
                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border border-gray-300 rounded-lg font-semibold">
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="px-4 py-2 bg-primary text-white rounded-lg font-semibold hover:bg-primary-dark disabled:opacity-60"
                        >
                            Simpan
                        </button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                show={!!toDelete}
                title="Hapus pecahan?"
                message={
                    toDelete
                        ? `Pecahan ${formatRupiah(toDelete.amount)} tidak bisa dipilih lagi. ${
                              toDelete.times_used > 0 ? `${toDelete.times_used} request yang sudah memakainya tetap tersimpan.` : ''
                          }`
                        : ''
                }
                confirmText="Ya, Hapus"
                type="danger"
                onConfirm={() => {
                    if (toDelete) {
                        router.delete(`/admin/voucher-denominations/${toDelete.id}`, {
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
