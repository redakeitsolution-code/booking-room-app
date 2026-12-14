import AdminLayout from '@/Layouts/AdminLayout';
import Modal from '@/Components/Modal';
import ConfirmDialog from '@/Components/ConfirmDialog';
import { Department, PageProps } from '@/types';
import { router, useForm } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import { FaEdit, FaPlus, FaTrash } from 'react-icons/fa';

interface DepartmentRow extends Department {
    bookings_count: number;
    voucher_quotas_count: number;
    managers_count: number;
}

const isInUse = (d: DepartmentRow) => d.bookings_count + d.voucher_quotas_count + d.managers_count > 0;

const usageText = (d: DepartmentRow) =>
    [
        d.bookings_count > 0 ? `${d.bookings_count} booking` : null,
        d.voucher_quotas_count > 0 ? `${d.voucher_quotas_count} periode voucher` : null,
        d.managers_count > 0 ? `${d.managers_count} sub admin` : null,
    ]
        .filter(Boolean)
        .join(' · ') || '—';

interface IndexProps extends PageProps {
    departments: DepartmentRow[];
}

export default function DepartmentsIndex({ departments = [] }: IndexProps) {
    const [showModal, setShowModal] = useState(false);
    const [editing, setEditing] = useState<DepartmentRow | null>(null);
    const [toDelete, setToDelete] = useState<DepartmentRow | null>(null);

    const form = useForm({
        code: '',
        name: '',
        is_active: true,
    });

    const editingInUse = !!editing && editing.bookings_count > 0;

    const openNew = () => {
        setEditing(null);
        form.setData({ code: '', name: '', is_active: true });
        form.clearErrors();
        setShowModal(true);
    };

    const openEdit = (row: DepartmentRow) => {
        setEditing(row);
        form.setData({ code: row.code, name: row.name, is_active: row.is_active });
        form.clearErrors();
        setShowModal(true);
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const opts = {
            preserveScroll: true,
            onSuccess: () => {
                setShowModal(false);
                form.reset();
            },
        };
        if (editing) {
            form.put(`/admin/departments/${editing.id}`, opts);
        } else {
            form.post('/admin/departments', opts);
        }
    };

    return (
        <AdminLayout>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b-2 border-gray-200">
                <div>
                    <h2 className="text-3xl font-bold text-primary">Kelola Departemen</h2>
                    <p className="text-sm text-gray-600 mt-1">
                        Daftar departemen untuk form booking ruangan dan modul voucher.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={openNew}
                    className="inline-flex items-center gap-2 bg-secondary text-white px-4 py-2 rounded-lg font-semibold"
                >
                    <FaPlus /> Tambah
                </button>
            </div>

            <div className="bg-white rounded-xl shadow-custom overflow-x-auto">
                {departments.length === 0 ? (
                    <p className="p-8 text-center text-gray-600">Belum ada departemen.</p>
                ) : (
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left font-semibold">Kode</th>
                                <th className="px-4 py-3 text-left font-semibold">Nama</th>
                                <th className="px-4 py-3 text-left font-semibold">Status</th>
                                <th className="px-4 py-3 text-left font-semibold">Dipakai</th>
                                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {departments.map((d) => (
                                <tr key={d.id} className="border-t border-gray-100">
                                    <td className="px-4 py-3 font-mono font-semibold">{d.code}</td>
                                    <td className="px-4 py-3">{d.name}</td>
                                    <td className="px-4 py-3">
                                        {d.is_active ? (
                                            <span className="text-secondary font-medium">Aktif</span>
                                        ) : (
                                            <span className="text-gray-500">Nonaktif</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-gray-600">{usageText(d)}</td>
                                    <td className="px-4 py-3 text-right whitespace-nowrap">
                                        <button
                                            type="button"
                                            onClick={() => openEdit(d)}
                                            className="text-primary p-2 hover:bg-gray-100 rounded"
                                            title="Edit"
                                        >
                                            <FaEdit />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setToDelete(d)}
                                            className="text-danger p-2 hover:bg-gray-100 rounded disabled:opacity-40 disabled:cursor-not-allowed"
                                            disabled={isInUse(d)}
                                            title={isInUse(d) ? 'Sudah dipakai. Nonaktifkan lewat Edit.' : 'Hapus'}
                                        >
                                            <FaTrash />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            <Modal
                show={showModal}
                onClose={() => setShowModal(false)}
                title={editing ? 'Edit departemen' : 'Tambah departemen'}
            >
                <form onSubmit={submit} className="space-y-3">
                    <div>
                        <label className="block text-sm font-semibold mb-1">Kode</label>
                        <input
                            type="text"
                            value={form.data.code}
                            onChange={(e) => form.setData('code', e.target.value.toUpperCase())}
                            className="w-full border rounded-lg px-3 py-2 font-mono disabled:bg-gray-100"
                            placeholder="Contoh: SED"
                            maxLength={20}
                            disabled={editingInUse}
                            required
                        />
                        {editingInUse && (
                            <p className="text-xs text-gray-500 mt-1">
                                Kode tidak bisa diubah karena sudah dipakai di data booking.
                            </p>
                        )}
                        {form.errors.code && <p className="text-red-500 text-sm mt-1">{form.errors.code}</p>}
                    </div>
                    <div>
                        <label className="block text-sm font-semibold mb-1">Nama</label>
                        <input
                            type="text"
                            value={form.data.name}
                            onChange={(e) => form.setData('name', e.target.value)}
                            className="w-full border rounded-lg px-3 py-2"
                            placeholder="Contoh: Strategic Funding Ecosystem Department"
                            required
                        />
                        {form.errors.name && <p className="text-red-500 text-sm mt-1">{form.errors.name}</p>}
                    </div>
                    <label className="inline-flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={form.data.is_active}
                            onChange={(e) => form.setData('is_active', e.target.checked)}
                        />
                        <span className="text-sm">Aktif (muncul di pilihan form)</span>
                    </label>
                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg">
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="px-4 py-2 bg-primary text-white rounded-lg font-semibold disabled:opacity-60"
                        >
                            Simpan
                        </button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                show={!!toDelete}
                title="Hapus departemen?"
                message={toDelete ? `Hapus "${toDelete.code} – ${toDelete.name}"?` : ''}
                onConfirm={() => {
                    if (toDelete) {
                        router.delete(`/admin/departments/${toDelete.id}`, {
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
