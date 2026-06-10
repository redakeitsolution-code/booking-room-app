import AdminLayout from '@/Layouts/AdminLayout';
import { PageProps } from '@/types';
import { Link, router } from '@inertiajs/react';
import ConfirmDialog from '@/Components/ConfirmDialog';
import Pagination from '@/Components/Pagination';
import { Paginated } from '@/types';
import { useState } from 'react';
import { FaEdit, FaTrash, FaUsers, FaPlus, FaCalendarAlt, FaTags } from 'react-icons/fa';

export interface AdminEventSummary {
    id: number;
    title: string;
    description: string | null;
    phase: string;
    classification: { id: number; name: string } | null;
    batches_count: number;
    created_at?: string;
}

interface IndexProps extends PageProps {
    events: Paginated<AdminEventSummary>;
}

const phaseLabel: Record<string, string> = {
    draft: 'Draft',
    waiting: 'Menunggu',
    open: 'Dibuka',
    closed: 'Ditutup',
};

export default function AdminEventsIndex({ events }: IndexProps) {
    const [toDelete, setToDelete] = useState<AdminEventSummary | null>(null);
    const eventRows = events?.data ?? [];

    return (
        <AdminLayout>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 pb-4 border-b-2 border-gray-200">
                <h2 className="text-3xl font-bold text-primary">Kelola Events</h2>
                <div className="flex flex-wrap gap-2">
                    <Link
                        href="/admin/events/calendar"
                        className="inline-flex items-center gap-2 border border-primary text-primary px-4 py-2.5 rounded-lg font-semibold hover:bg-primary/5"
                    >
                        <FaCalendarAlt /> Kalender
                    </Link>
                    <Link
                        href="/admin/event-classifications"
                        className="inline-flex items-center gap-2 border border-gray-300 text-gray-700 px-4 py-2.5 rounded-lg font-semibold hover:bg-gray-50"
                    >
                        <FaTags /> Klasifikasi
                    </Link>
                    <Link
                        href="/admin/events/create"
                        className="inline-flex items-center justify-center gap-2 bg-primary text-white px-4 py-2.5 rounded-lg font-semibold hover:opacity-90"
                    >
                        <FaPlus /> Buat Event
                    </Link>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-custom overflow-hidden">
                {eventRows.length === 0 ? (
                    <p className="p-8 text-gray-600 text-center">Belum ada event.</p>
                ) : (
                    <>
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Judul</th>
                                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Klasifikasi</th>
                                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Fase</th>
                                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Batch</th>
                                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {eventRows.map((ev) => (
                                    <tr key={ev.id} className="border-t border-gray-100 hover:bg-gray-50">
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-gray-900">{ev.title}</div>
                                            {ev.description && (
                                                <div className="text-sm text-gray-500 line-clamp-2">{ev.description}</div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-600">
                                            {ev.classification?.name ?? '—'}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="text-sm font-medium text-gray-700">
                                                {phaseLabel[ev.phase] ?? ev.phase}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-600">{ev.batches_count}</td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="flex flex-wrap justify-end gap-2">
                                                <Link
                                                    href={`/admin/events/${ev.id}/edit`}
                                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-secondary text-white text-sm font-semibold hover:opacity-90"
                                                >
                                                    <FaEdit /> Edit
                                                </Link>
                                                <Link
                                                    href={`/admin/events/${ev.id}/participants`}
                                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-warning text-white text-sm font-semibold hover:opacity-90"
                                                >
                                                    <FaUsers /> Peserta
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => setToDelete(ev)}
                                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-danger text-white text-sm font-semibold hover:opacity-90"
                                                >
                                                    <FaTrash /> Hapus
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <Pagination paginator={events} />
                    </>
                )}
            </div>

            <ConfirmDialog
                show={!!toDelete}
                title="Hapus event?"
                message={toDelete ? `Event "${toDelete.title}" dan semua batch serta pendaftarannya akan dihapus.` : ''}
                onConfirm={() => {
                    if (toDelete) {
                        router.delete(`/admin/events/${toDelete.id}`, {
                            onFinish: () => setToDelete(null),
                        });
                    }
                }}
                onCancel={() => setToDelete(null)}
            />
        </AdminLayout>
    );
}
