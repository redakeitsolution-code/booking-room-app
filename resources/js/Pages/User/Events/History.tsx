import UserLayout from '@/Layouts/UserLayout';
import { PageProps } from '@/types';
import { Link } from '@inertiajs/react';
import { formatDateIndonesian } from '@/utils/dateFormatter';
import { useState } from 'react';

interface HistoryItem {
    enrollment_id: number;
    status: string;
    session_end_at: string;
    is_past: boolean;
    event: { id: number; title: string };
    batch: {
        id: number;
        name: string;
        specialty: string | null;
        session_date: string;
        start_time: string;
        end_time: string;
        sessions_count: number;
        material: string | null;
    };
}

interface HistoryProps extends PageProps {
    upcoming: HistoryItem[];
    past: HistoryItem[];
}

export default function UserEventsHistory({ upcoming = [], past = [] }: HistoryProps) {
    const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
    const list = tab === 'upcoming' ? upcoming : past;

    return (
        <UserLayout>
            <div className="mb-6 pb-4 border-b-2 border-gray-200 flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-3xl font-bold text-primary">Riwayat kelas</h2>
                <Link href="/events" className="text-primary font-semibold hover:underline">
                    ← Events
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

            <div className="space-y-4">
                {list.length === 0 ? (
                    <p className="text-gray-600 bg-white rounded-xl shadow-custom p-8 text-center">Tidak ada data.</p>
                ) : (
                    list.map((row) => (
                        <div key={row.enrollment_id} className="bg-white rounded-xl shadow-custom p-5">
                            <div className="text-sm text-gray-500">{row.event.title}</div>
                            <h3 className="text-lg font-bold text-primary mt-1">{row.batch.name}</h3>
                            {row.batch.specialty && <p className="text-secondary font-medium text-sm">{row.batch.specialty}</p>}
                            <p className="text-gray-700 mt-2">
                                {formatDateIndonesian(row.batch.session_date)} · {row.batch.start_time} –{' '}
                                {row.batch.end_time} | {row.batch.sessions_count} sesi
                            </p>
                            {row.batch.material && (
                                <p className="text-sm text-gray-600 mt-2">
                                    <span className="font-semibold">Materi:</span> {row.batch.material}
                                </p>
                            )}
                            <p className="text-xs text-gray-500 mt-2">
                                Status: {row.status === 'confirmed' ? 'Terkonfirmasi' : 'Daftar tunggu'}
                            </p>
                        </div>
                    ))
                )}
            </div>
        </UserLayout>
    );
}
