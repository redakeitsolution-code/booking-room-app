import AdminLayout from '@/Layouts/AdminLayout';
import ConfirmDialog from '@/Components/ConfirmDialog';
import Pagination from '@/Components/Pagination';
import { PageProps, Paginated } from '@/types';
import { Link, router } from '@inertiajs/react';
import { formatDateIndonesian } from '@/utils/dateFormatter';
import { useState } from 'react';
import { AdminEventBatchRow } from './Edit';

interface ParticipantRow {
    id: number;
    status: string;
    user: {
        id: number;
        name: string;
        email: string | null;
        personal_number: string | null;
    };
    batch: AdminEventBatchRow;
}

interface ParticipantsProps extends PageProps {
    event: {
        id: number;
        title: string;
        description: string | null;
        phase: string;
        batches_count: number;
    };
    tab: 'upcoming' | 'past';
    enrollments: Paginated<ParticipantRow>;
}

export default function AdminEventsParticipants({ event, tab, enrollments }: ParticipantsProps) {
    const enrollmentRows = enrollments?.data ?? [];
    const [showCancelConfirm, setShowCancelConfirm] = useState(false);
    const [enrollmentToCancel, setEnrollmentToCancel] = useState<{
        id: number;
        userName: string;
        batchName: string;
    } | null>(null);

    const setTab = (t: 'upcoming' | 'past') => {
        router.get(`/admin/events/${event.id}/participants`, { tab: t, page: 1 }, { preserveState: true, replace: true });
    };

    const openCancelEnrollment = (row: ParticipantRow) => {
        setEnrollmentToCancel({
            id: row.id,
            userName: row.user.name,
            batchName: row.batch.name,
        });
        setShowCancelConfirm(true);
    };

    const confirmCancelEnrollment = () => {
        if (enrollmentToCancel) {
            router.post(`/admin/event-enrollments/${enrollmentToCancel.id}/cancel`);
        }
        setShowCancelConfirm(false);
        setEnrollmentToCancel(null);
    };

    return (
        <AdminLayout>
            <div className="mb-6 pb-4 border-b-2 border-gray-200 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-primary">Peserta event</h2>
                    <p className="text-gray-600 mt-1">{event.title}</p>
                </div>
                <Link href={`/admin/events/${event.id}/edit`} className="text-primary font-semibold hover:underline">
                    Kembali ke edit event
                </Link>
            </div>

            <div className="flex gap-2 mb-6">
                <button
                    type="button"
                    onClick={() => setTab('upcoming')}
                    className={`px-4 py-2 rounded-lg font-semibold ${
                        tab === 'upcoming' ? 'bg-primary text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                >
                    Mendatang
                </button>
                <button
                    type="button"
                    onClick={() => setTab('past')}
                    className={`px-4 py-2 rounded-lg font-semibold ${
                        tab === 'past' ? 'bg-primary text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                >
                    Sudah diikuti
                </button>
            </div>

            <div className="bg-white rounded-xl shadow-custom overflow-hidden">
                {enrollmentRows.length === 0 ? (
                    <p className="p-8 text-center text-gray-600">Tidak ada data untuk tab ini.</p>
                ) : (
                    <>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Peserta</th>
                                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Batch</th>
                                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Jadwal</th>
                                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
                                    <th className="px-4 py-3 text-right font-semibold text-gray-700">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {enrollmentRows.map((row) => (
                                    <tr key={row.id} className="border-t border-gray-100">
                                        <td className="px-4 py-3">
                                            <div className="font-medium">{row.user.name}</div>
                                            <div className="text-gray-500 text-xs">
                                                {row.user.email || row.user.personal_number || '—'}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div>{row.batch.name}</div>
                                            <div className="text-gray-500 text-xs">{row.batch.specialty || '—'}</div>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            {formatDateIndonesian(row.batch.session_date)}
                                            <div className="text-gray-500 text-xs">
                                                {row.batch.start_time} – {row.batch.end_time}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            {row.status === 'confirmed' ? (
                                                <span className="text-secondary font-medium">Terkonfirmasi</span>
                                            ) : (
                                                <span className="text-warning font-medium">Menunggu</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            {tab === 'upcoming' && (
                                                <button
                                                    type="button"
                                                    onClick={() => openCancelEnrollment(row)}
                                                    className="text-danger font-semibold hover:underline text-sm"
                                                >
                                                    Batalkan
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <Pagination paginator={enrollments} />
                    </>
                )}
            </div>

            <ConfirmDialog
                show={showCancelConfirm}
                title="Batalkan pendaftaran peserta"
                message={
                    enrollmentToCancel
                        ? `Batalkan pendaftaran ${enrollmentToCancel.userName} dari kelas "${enrollmentToCancel.batchName}"?\n\nTindakan ini dapat mempromosikan peserta daftar tunggu jika kuota terbatas.`
                        : ''
                }
                confirmText="Ya, batalkan"
                cancelText="Tidak"
                onConfirm={confirmCancelEnrollment}
                onCancel={() => {
                    setShowCancelConfirm(false);
                    setEnrollmentToCancel(null);
                }}
                type="warning"
            />
        </AdminLayout>
    );
}
