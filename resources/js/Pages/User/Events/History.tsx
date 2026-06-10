import UserLayout from '@/Layouts/UserLayout';
import { PageProps } from '@/types';
import { Link } from '@inertiajs/react';
import { formatDateIndonesian } from '@/utils/dateFormatter';

interface HistoryItem {
    enrollment_id: number;
    status: string;
    event: {
        id: number;
        title: string;
        classification: { id: number; name: string } | null;
    };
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
    past: HistoryItem[];
}

export default function UserEventsHistory({ past = [] }: HistoryProps) {
    return (
        <UserLayout>
            <div className="mb-6 pb-4 border-b-2 border-gray-200">
                <Link href="/events" className="text-primary font-semibold hover:underline text-sm">
                    ← Kembali ke Events
                </Link>
                <h2 className="text-3xl font-bold text-primary mt-2">Riwayat kelas</h2>
                <p className="text-gray-600 text-sm mt-2">Kelas yang sudah Anda ikuti.</p>
            </div>

            {past.length === 0 ? (
                <div className="bg-white rounded-xl shadow-custom p-8 text-center text-gray-600">
                    Belum ada riwayat kelas.
                </div>
            ) : (
                <div className="space-y-3">
                    {past.map((row) => (
                        <div key={row.enrollment_id} className="bg-white rounded-xl shadow-custom p-4 border border-gray-100">
                            <Link href={`/events/${row.event.id}`} className="font-bold text-primary hover:underline">
                                {row.event.title}
                            </Link>
                            {row.event.classification && (
                                <span className="ml-2 text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                                    {row.event.classification.name}
                                </span>
                            )}
                            <p className="font-medium text-gray-900 mt-2">{row.batch.name}</p>
                            {row.batch.specialty && (
                                <p className="text-secondary text-sm font-medium">{row.batch.specialty}</p>
                            )}
                            <p className="text-sm text-gray-600 mt-1">
                                {formatDateIndonesian(row.batch.session_date)} · {row.batch.start_time} – {row.batch.end_time}
                            </p>
                            <span className="inline-block mt-2 text-xs font-semibold px-2 py-0.5 rounded bg-gray-100 text-gray-600">
                                Selesai
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </UserLayout>
    );
}
