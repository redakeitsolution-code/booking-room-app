import AdminLayout from '@/Layouts/AdminLayout';
import Modal from '@/Components/Modal';
import ConfirmDialog from '@/Components/ConfirmDialog';
import Pagination from '@/Components/Pagination';
import { PageProps, Paginated } from '@/types';
import { Link, useForm, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import { FaPlus, FaEdit, FaTrash } from 'react-icons/fa';
import { formatDateIndonesian } from '@/utils/dateFormatter';

export interface AdminEventBatchRow {
    id: number;
    event_id: number;
    name: string;
    specialty: string | null;
    session_date: string;
    start_time: string;
    end_time: string;
    sessions_count: number;
    material: string | null;
    max_participants: number | null;
    allow_cross_batch_duplicate: boolean;
    allow_cross_event_enrollment: boolean;
    confirmed_count: number;
    remaining_slots: number | null;
    is_unlimited: boolean;
}

interface EditProps extends PageProps {
    event: {
        id: number;
        title: string;
        description: string | null;
        event_classification_id: number | null;
        publish_start_at: string | null;
        publish_end_at: string | null;
    };
    batches: Paginated<AdminEventBatchRow>;
    classifications: { id: number; name: string }[];
}

const emptyBatch = {
    name: '',
    specialty: '',
    session_date: '',
    start_time: '07:30',
    end_time: '11:20',
    sessions_count: 4,
    material: '',
    max_participants: '' as string | number,
    unlimited_capacity: true,
    allow_cross_batch_duplicate: false,
    allow_cross_event_enrollment: false,
};

export default function AdminEventsEdit({ event, batches, classifications = [] }: EditProps) {
    const batchRows = batches?.data ?? [];
    const [showBatchModal, setShowBatchModal] = useState(false);
    const [editingBatch, setEditingBatch] = useState<AdminEventBatchRow | null>(null);
    const [batchToDelete, setBatchToDelete] = useState<AdminEventBatchRow | null>(null);

    const eventForm = useForm({
        title: event.title,
        description: event.description ?? '',
        event_classification_id: event.event_classification_id ?? ('' as string | number),
        publish_start_at: event.publish_start_at ?? '',
        publish_end_at: event.publish_end_at ?? '',
    });

    const batchForm = useForm({ ...emptyBatch });

    const openNewBatch = () => {
        setEditingBatch(null);
        batchForm.setData({ ...emptyBatch });
        batchForm.clearErrors();
        setShowBatchModal(true);
    };

    const openEditBatch = (b: AdminEventBatchRow) => {
        setEditingBatch(b);
        batchForm.setData({
            name: b.name,
            specialty: b.specialty ?? '',
            session_date: b.session_date,
            start_time: b.start_time,
            end_time: b.end_time,
            sessions_count: b.sessions_count,
            material: b.material ?? '',
            max_participants: b.is_unlimited ? '' : (b.max_participants ?? ''),
            unlimited_capacity: b.is_unlimited,
            allow_cross_batch_duplicate: b.allow_cross_batch_duplicate,
            allow_cross_event_enrollment: b.allow_cross_event_enrollment,
        });
        batchForm.clearErrors();
        setShowBatchModal(true);
    };

    const submitEvent = (e: FormEvent) => {
        e.preventDefault();
        eventForm.transform((d) => ({
            ...d,
            event_classification_id: d.event_classification_id || null,
            publish_start_at: d.publish_start_at || null,
            publish_end_at: d.publish_end_at || null,
        }));
        eventForm.put(`/admin/events/${event.id}`);
    };

    const submitBatch = (e: FormEvent) => {
        e.preventDefault();
        const payload = {
            name: batchForm.data.name,
            specialty: batchForm.data.specialty || null,
            session_date: batchForm.data.session_date,
            start_time: batchForm.data.start_time,
            end_time: batchForm.data.end_time,
            sessions_count: Number(batchForm.data.sessions_count),
            material: batchForm.data.material || null,
            max_participants: batchForm.data.unlimited_capacity ? null : Number(batchForm.data.max_participants),
            unlimited_capacity: batchForm.data.unlimited_capacity,
            allow_cross_batch_duplicate: batchForm.data.allow_cross_batch_duplicate,
            allow_cross_event_enrollment: batchForm.data.allow_cross_event_enrollment,
        };

        const opts = {
            preserveScroll: true,
            onSuccess: () => {
                setShowBatchModal(false);
                batchForm.reset();
                batchForm.setData({ ...emptyBatch });
            },
        };

        if (editingBatch) {
            router.put(`/admin/event-batches/${editingBatch.id}`, payload, opts);
        } else {
            router.post(`/admin/events/${event.id}/batches`, payload, opts);
        }
    };

    return (
        <AdminLayout>
            <div className="mb-6 pb-4 border-b-2 border-gray-200 flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-3xl font-bold text-primary">Edit Event</h2>
                <div className="flex flex-wrap gap-3">
                    <Link
                        href={`/admin/events/${event.id}/participants`}
                        className="text-warning font-semibold hover:underline"
                    >
                        Lihat peserta
                    </Link>
                    <Link href="/admin/events" className="text-primary font-semibold hover:underline">
                        Kembali ke daftar
                    </Link>
                </div>
            </div>

            <form onSubmit={submitEvent} className="bg-white rounded-xl shadow-custom p-6 mb-8 max-w-2xl space-y-4">
                <h3 className="text-lg font-bold text-gray-800">Data event</h3>
                <div>
                    <label className="block font-semibold text-gray-700 mb-1">Judul</label>
                    <input
                        type="text"
                        value={eventForm.data.title}
                        onChange={(e) => eventForm.setData('title', e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:outline-none"
                        required
                    />
                    {eventForm.errors.title && <p className="text-danger text-sm mt-1">{eventForm.errors.title}</p>}
                </div>
                <div>
                    <label className="block font-semibold text-gray-700 mb-1">Deskripsi</label>
                    <textarea
                        value={eventForm.data.description}
                        onChange={(e) => eventForm.setData('description', e.target.value)}
                        rows={3}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:outline-none"
                    />
                </div>
                <div>
                    <label className="block font-semibold text-gray-700 mb-1">Klasifikasi event</label>
                    <select
                        value={eventForm.data.event_classification_id}
                        onChange={(e) => eventForm.setData('event_classification_id', e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:outline-none"
                    >
                        <option value="">— Pilih klasifikasi —</option>
                        {classifications.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1">Publish mulai</label>
                        <input
                            type="datetime-local"
                            value={eventForm.data.publish_start_at}
                            onChange={(e) => eventForm.setData('publish_start_at', e.target.value)}
                            className="w-full border border-gray-300 rounded-lg px-4 py-2"
                        />
                        <p className="text-xs text-gray-500 mt-1">Waktu WIB (Asia/Jakarta)</p>
                    </div>
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1">Publish sampai</label>
                        <input
                            type="datetime-local"
                            value={eventForm.data.publish_end_at}
                            onChange={(e) => eventForm.setData('publish_end_at', e.target.value)}
                            className="w-full border border-gray-300 rounded-lg px-4 py-2"
                        />
                        <p className="text-xs text-gray-500 mt-1">Waktu WIB (Asia/Jakarta)</p>
                    </div>
                </div>
                <button
                    type="submit"
                    disabled={eventForm.processing}
                    className="bg-primary text-white px-6 py-2.5 rounded-lg font-semibold hover:opacity-90 disabled:opacity-50"
                >
                    Simpan event
                </button>
            </form>

            <div className="bg-white rounded-xl shadow-custom p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                    <h3 className="text-lg font-bold text-gray-800">Batch / Kelas</h3>
                    <button
                        type="button"
                        onClick={openNewBatch}
                        className="inline-flex items-center gap-2 bg-secondary text-white px-4 py-2 rounded-lg font-semibold hover:opacity-90"
                    >
                        <FaPlus /> Tambah batch
                    </button>
                </div>

                {batchRows.length === 0 ? (
                    <p className="text-gray-600">Belum ada batch. Tambahkan kelas dengan jadwal dan materi.</p>
                ) : (
                    <>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-3 py-2 text-left font-semibold text-gray-700">Nama</th>
                                    <th className="px-3 py-2 text-left font-semibold text-gray-700">Spesialisasi</th>
                                    <th className="px-3 py-2 text-left font-semibold text-gray-700">Tanggal</th>
                                    <th className="px-3 py-2 text-left font-semibold text-gray-700">Waktu</th>
                                    <th className="px-3 py-2 text-left font-semibold text-gray-700">Kuota</th>
                                    <th className="px-3 py-2 text-right font-semibold text-gray-700">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {batchRows.map((b) => (
                                    <tr key={b.id} className="border-t border-gray-100">
                                        <td className="px-3 py-2 font-medium">{b.name}</td>
                                        <td className="px-3 py-2 text-gray-600">{b.specialty || '—'}</td>
                                        <td className="px-3 py-2">{formatDateIndonesian(b.session_date)}</td>
                                        <td className="px-3 py-2 whitespace-nowrap">
                                            {b.start_time} – {b.end_time} | {b.sessions_count} sesi
                                        </td>
                                        <td className="px-3 py-2">
                                            {b.is_unlimited ? (
                                                <span className="text-secondary font-medium">Tanpa batas</span>
                                            ) : (
                                                <span>
                                                    {b.confirmed_count}/{b.max_participants}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            <button
                                                type="button"
                                                onClick={() => openEditBatch(b)}
                                                className="text-primary p-2 hover:bg-gray-100 rounded"
                                                title="Edit"
                                            >
                                                <FaEdit />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setBatchToDelete(b)}
                                                className="text-danger p-2 hover:bg-gray-100 rounded"
                                                title="Hapus"
                                            >
                                                <FaTrash />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <Pagination paginator={batches} />
                    </>
                )}
            </div>

            <Modal
                show={showBatchModal}
                onClose={() => setShowBatchModal(false)}
                title={editingBatch ? 'Edit batch' : 'Tambah batch'}
                maxWidth="lg"
            >
                <form onSubmit={submitBatch} className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Nama kelas</label>
                            <input
                                type="text"
                                value={batchForm.data.name}
                                onChange={(e) => batchForm.setData('name', e.target.value)}
                                className="w-full border rounded-lg px-3 py-2"
                                required
                            />
                            {batchForm.errors.name && <p className="text-danger text-xs mt-1">{batchForm.errors.name}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Spesialisasi / track</label>
                            <input
                                type="text"
                                value={batchForm.data.specialty}
                                onChange={(e) => batchForm.setData('specialty', e.target.value)}
                                className="w-full border rounded-lg px-3 py-2"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Tanggal sesi</label>
                            <input
                                type="date"
                                value={batchForm.data.session_date}
                                onChange={(e) => batchForm.setData('session_date', e.target.value)}
                                className="w-full border rounded-lg px-3 py-2"
                                required
                            />
                            {batchForm.errors.session_date && (
                                <p className="text-danger text-xs mt-1">{batchForm.errors.session_date}</p>
                            )}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Mulai</label>
                                <input
                                    type="time"
                                    value={batchForm.data.start_time}
                                    onChange={(e) => batchForm.setData('start_time', e.target.value)}
                                    className="w-full border rounded-lg px-3 py-2"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Selesai</label>
                                <input
                                    type="time"
                                    value={batchForm.data.end_time}
                                    onChange={(e) => batchForm.setData('end_time', e.target.value)}
                                    className="w-full border rounded-lg px-3 py-2"
                                    required
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Jumlah sesi</label>
                            <input
                                type="number"
                                min={1}
                                value={batchForm.data.sessions_count}
                                onChange={(e) => batchForm.setData('sessions_count', parseInt(e.target.value, 10) || 1)}
                                className="w-full border rounded-lg px-3 py-2"
                                required
                            />
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Materi</label>
                            <textarea
                                value={batchForm.data.material}
                                onChange={(e) => batchForm.setData('material', e.target.value)}
                                rows={2}
                                className="w-full border rounded-lg px-3 py-2"
                            />
                        </div>
                        <div className="md:col-span-2 flex flex-wrap items-center gap-4">
                            <label className="inline-flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={batchForm.data.unlimited_capacity}
                                    onChange={(e) => batchForm.setData('unlimited_capacity', e.target.checked)}
                                />
                                <span className="text-sm font-medium text-gray-700">Tanpa batas peserta</span>
                            </label>
                            {!batchForm.data.unlimited_capacity && (
                                <div className="flex items-center gap-2">
                                    <label className="text-sm font-semibold text-gray-700">Maks peserta</label>
                                    <input
                                        type="number"
                                        min={1}
                                        value={batchForm.data.max_participants}
                                        onChange={(e) => batchForm.setData('max_participants', e.target.value)}
                                        className="border rounded-lg px-3 py-2 w-32"
                                        required={!batchForm.data.unlimited_capacity}
                                    />
                                </div>
                            )}
                        </div>
                        <div className="md:col-span-2">
                            <label className="inline-flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={batchForm.data.allow_cross_batch_duplicate}
                                    onChange={(e) => batchForm.setData('allow_cross_batch_duplicate', e.target.checked)}
                                />
                                <span className="text-sm text-gray-700">
                                    Izinkan peserta yang sudah terdaftar di batch lain (event yang sama) mendaftar di batch ini
                                </span>
                            </label>
                        </div>
                        <div className="md:col-span-2">
                            <label className="inline-flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={batchForm.data.allow_cross_event_enrollment}
                                    onChange={(e) => batchForm.setData('allow_cross_event_enrollment', e.target.checked)}
                                />
                                <span className="text-sm text-gray-700">
                                    Izinkan peserta yang masih terdaftar di event lain mendaftar di batch ini
                                </span>
                            </label>
                        </div>
                    </div>
                    {batchForm.errors.end_time && <p className="text-danger text-sm">{batchForm.errors.end_time}</p>}
                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={() => setShowBatchModal(false)}
                            className="px-4 py-2 border rounded-lg font-semibold text-gray-700 hover:bg-gray-50"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={batchForm.processing}
                            className="px-4 py-2 bg-primary text-white rounded-lg font-semibold disabled:opacity-50"
                        >
                            Simpan batch
                        </button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                show={!!batchToDelete}
                title="Hapus batch?"
                message={batchToDelete ? `Batch "${batchToDelete.name}" akan dihapus beserta pendaftarannya.` : ''}
                onConfirm={() => {
                    if (batchToDelete) {
                        router.delete(`/admin/event-batches/${batchToDelete.id}`, {
                            onFinish: () => setBatchToDelete(null),
                        });
                    }
                }}
                onCancel={() => setBatchToDelete(null)}
            />
        </AdminLayout>
    );
}
