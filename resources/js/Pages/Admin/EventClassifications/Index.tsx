import AdminLayout from '@/Layouts/AdminLayout';
import Modal from '@/Components/Modal';
import ConfirmDialog from '@/Components/ConfirmDialog';
import Pagination from '@/Components/Pagination';
import { PageProps, Paginated } from '@/types';
import { Link, router, useForm } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import { FaEdit, FaPlus, FaTrash } from 'react-icons/fa';

interface ClassificationRow {
    id: number;
    name: string;
    description: string | null;
    is_active: boolean;
    events_count: number;
}

interface IndexProps extends PageProps {
    classifications: Paginated<ClassificationRow>;
}

export default function EventClassificationsIndex({ classifications }: IndexProps) {
    const classificationRows = classifications?.data ?? [];
    const [showModal, setShowModal] = useState(false);
    const [editing, setEditing] = useState<ClassificationRow | null>(null);
    const [toDelete, setToDelete] = useState<ClassificationRow | null>(null);

    const form = useForm({
        name: '',
        description: '',
        is_active: true,
    });

    const openNew = () => {
        setEditing(null);
        form.setData({ name: '', description: '', is_active: true });
        form.clearErrors();
        setShowModal(true);
    };

    const openEdit = (row: ClassificationRow) => {
        setEditing(row);
        form.setData({
            name: row.name,
            description: row.description ?? '',
            is_active: row.is_active,
        });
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
            router.put(`/admin/event-classifications/${editing.id}`, form.data, opts);
        } else {
            router.post('/admin/event-classifications', form.data, opts);
        }
    };

    return (
        <AdminLayout>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b-2 border-gray-200">
                <h2 className="text-3xl font-bold text-primary">Klasifikasi Event</h2>
                <div className="flex flex-wrap gap-3">
                    <button
                        type="button"
                        onClick={openNew}
                        className="inline-flex items-center gap-2 bg-secondary text-white px-4 py-2 rounded-lg font-semibold"
                    >
                        <FaPlus /> Tambah
                    </button>
                    <Link href="/admin/events" className="text-primary font-semibold hover:underline py-2">
                        ← Events
                    </Link>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-custom overflow-hidden">
                {classificationRows.length === 0 ? (
                    <p className="p-8 text-center text-gray-600">Belum ada klasifikasi.</p>
                ) : (
                    <>
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left font-semibold">Nama</th>
                                <th className="px-4 py-3 text-left font-semibold">Deskripsi</th>
                                <th className="px-4 py-3 text-left font-semibold">Status</th>
                                <th className="px-4 py-3 text-left font-semibold">Digunakan</th>
                                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {classificationRows.map((c) => (
                                <tr key={c.id} className="border-t border-gray-100">
                                    <td className="px-4 py-3 font-medium">{c.name}</td>
                                    <td className="px-4 py-3 text-gray-600">{c.description || '—'}</td>
                                    <td className="px-4 py-3">
                                        {c.is_active ? (
                                            <span className="text-secondary font-medium">Aktif</span>
                                        ) : (
                                            <span className="text-gray-500">Nonaktif</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">{c.events_count} event</td>
                                    <td className="px-4 py-3 text-right">
                                        <button
                                            type="button"
                                            onClick={() => openEdit(c)}
                                            className="text-primary p-2 hover:bg-gray-100 rounded"
                                        >
                                            <FaEdit />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setToDelete(c)}
                                            className="text-danger p-2 hover:bg-gray-100 rounded"
                                            disabled={c.events_count > 0}
                                        >
                                            <FaTrash />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <Pagination paginator={classifications} />
                    </>
                )}
            </div>

            <Modal
                show={showModal}
                onClose={() => setShowModal(false)}
                title={editing ? 'Edit klasifikasi' : 'Tambah klasifikasi'}
            >
                <form onSubmit={submit} className="space-y-3">
                    <div>
                        <label className="block text-sm font-semibold mb-1">Nama</label>
                        <input
                            type="text"
                            value={form.data.name}
                            onChange={(e) => form.setData('name', e.target.value)}
                            className="w-full border rounded-lg px-3 py-2"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold mb-1">Deskripsi</label>
                        <textarea
                            value={form.data.description}
                            onChange={(e) => form.setData('description', e.target.value)}
                            rows={2}
                            className="w-full border rounded-lg px-3 py-2"
                        />
                    </div>
                    <label className="inline-flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={form.data.is_active}
                            onChange={(e) => form.setData('is_active', e.target.checked)}
                        />
                        <span className="text-sm">Aktif</span>
                    </label>
                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg">
                            Batal
                        </button>
                        <button type="submit" className="px-4 py-2 bg-primary text-white rounded-lg font-semibold">
                            Simpan
                        </button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                show={!!toDelete}
                title="Hapus klasifikasi?"
                message={toDelete ? `Hapus "${toDelete.name}"?` : ''}
                onConfirm={() => {
                    if (toDelete) {
                        router.delete(`/admin/event-classifications/${toDelete.id}`, {
                            onFinish: () => setToDelete(null),
                        });
                    }
                }}
                onCancel={() => setToDelete(null)}
            />
        </AdminLayout>
    );
}
