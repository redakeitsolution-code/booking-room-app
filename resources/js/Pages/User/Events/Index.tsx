import { useEffect, useState } from 'react';
import UserLayout from '@/Layouts/UserLayout';
import EnrollmentScheduleInfo from '@/Components/EnrollmentScheduleInfo';
import { PageProps } from '@/types';
import { Link } from '@inertiajs/react';
import { FaChevronRight, FaCalendarAlt } from 'react-icons/fa';
import { formatDateIndonesian } from '@/utils/dateFormatter';
import { getEffectivePhase } from '@/utils/enrollmentSchedule';

interface Classification {
    id: number;
    name: string;
}

interface MyUpcomingItem {
    enrollment_id: number;
    status: string;
    event: { id: number; title: string; classification: Classification | null };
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

interface AvailableEvent {
    id: number;
    title: string;
    description: string | null;
    batches_count: number;
    phase: 'waiting' | 'open' | 'closed';
    classification: Classification | null;
    publish_start_at: string | null;
    publish_end_at: string | null;
    earliest_session_date: string | null;
}

interface IndexProps extends PageProps {
    myUpcoming: MyUpcomingItem[];
    availableEvents: AvailableEvent[];
    canEnroll: boolean;
}

const phaseBadge: Record<string, string> = {
    waiting: 'bg-amber-100 text-amber-800',
    open: 'bg-green-100 text-secondary',
    closed: 'bg-gray-100 text-gray-600',
};

const phaseLabel: Record<string, string> = {
    waiting: 'Akan datang',
    open: 'Pendaftaran dibuka',
    closed: 'Pendaftaran ditutup',
};

export default function UserEventsIndex({ myUpcoming = [], availableEvents = [], canEnroll = true }: IndexProps) {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        const id = window.setInterval(() => setNow(Date.now()), 1000);

        return () => window.clearInterval(id);
    }, []);

    return (
        <UserLayout>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 pb-4 border-b-2 border-gray-200">
                <div>
                    <h2 className="text-3xl font-bold text-primary">Events</h2>
                    <p className="text-gray-600 text-sm mt-2 max-w-2xl">
                        Kelas mendatang Anda dan program event yang tersedia. Pilih program lalu daftar ke batch yang diinginkan.
                    </p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <Link
                        href="/events/calendar"
                        className="inline-flex items-center gap-2 text-primary font-semibold hover:underline text-sm"
                    >
                        <FaCalendarAlt /> Kalender events
                    </Link>
                    <Link href="/events/history" className="text-secondary font-semibold hover:underline text-sm">
                        Riwayat kelas
                    </Link>
                </div>
            </div>

            {myUpcoming.length > 0 && (
                <section id="upcoming" className="mb-10">
                    <h3 className="text-xl font-bold text-gray-800 mb-4">Kelas mendatang saya</h3>
                    <div className="space-y-3">
                        {myUpcoming.map((row) => (
                            <div
                                key={row.enrollment_id}
                                className="bg-white rounded-xl shadow-custom p-4 border border-primary/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                            >
                                <div>
                                    <Link
                                        href={`/events/${row.event.id}`}
                                        className="font-bold text-primary hover:underline"
                                    >
                                        {row.event.title}
                                    </Link>
                                    {row.event.classification && (
                                        <span className="ml-2 text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                                            {row.event.classification.name}
                                        </span>
                                    )}
                                    <p className="font-medium text-gray-900 mt-1">{row.batch.name}</p>
                                    {row.batch.specialty && (
                                        <p className="text-secondary text-sm font-medium">{row.batch.specialty}</p>
                                    )}
                                    <p className="text-sm text-gray-600 mt-1">
                                        Kelas: {formatDateIndonesian(row.batch.session_date)} · {row.batch.start_time} –{' '}
                                        {row.batch.end_time}
                                    </p>
                                </div>
                                <span className="text-sm font-semibold px-3 py-1 rounded-lg shrink-0 bg-green-100 text-secondary">
                                    Terkonfirmasi
                                </span>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            <section>
                <h3 className="text-xl font-bold text-gray-800 mb-4">Program events</h3>
                {availableEvents.length === 0 ? (
                    <div className="bg-white rounded-xl shadow-custom p-8 text-center text-gray-600">
                        Belum ada event yang tersedia.
                    </div>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                        {availableEvents.map((ev) => {
                            const phase = getEffectivePhase(ev.publish_start_at, ev.publish_end_at, now);

                            return (
                            <Link
                                key={ev.id}
                                href={`/events/${ev.id}`}
                                className="bg-white rounded-xl shadow-custom p-5 hover:shadow-lg transition-shadow border border-transparent hover:border-primary/20 flex items-start justify-between gap-3 group"
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2 mb-1">
                                        <h3 className="text-lg font-bold text-primary group-hover:underline">{ev.title}</h3>
                                        {ev.classification && (
                                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                                                {ev.classification.name}
                                            </span>
                                        )}
                                    </div>
                                    {ev.description && (
                                        <p className="text-sm text-gray-600 line-clamp-2">{ev.description}</p>
                                    )}
                                    <div className="flex flex-wrap items-center gap-2 mt-3">
                                        <span
                                            className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                                                phaseBadge[phase] ?? 'bg-gray-100 text-gray-600'
                                            }`}
                                        >
                                            {phaseLabel[phase] ?? phase}
                                        </span>
                                        <span className="text-sm text-gray-500">{ev.batches_count} kelas</span>
                                        {ev.earliest_session_date && (
                                            <span className="text-sm text-gray-500">
                                                Kelas mulai {formatDateIndonesian(ev.earliest_session_date)}
                                            </span>
                                        )}
                                    </div>
                                    <EnrollmentScheduleInfo
                                        phase={phase}
                                        publishStartAt={ev.publish_start_at}
                                        publishEndAt={ev.publish_end_at}
                                        compact
                                    />
                                    {!canEnroll && phase === 'open' && (
                                        <p className="text-xs text-gray-500 mt-2">Mode lihat saja — tidak dapat mendaftar</p>
                                    )}
                                </div>
                                <FaChevronRight className="text-gray-400 mt-1 shrink-0 group-hover:text-primary" />
                            </Link>
                            );
                        })}
                    </div>
                )}
            </section>
        </UserLayout>
    );
}
