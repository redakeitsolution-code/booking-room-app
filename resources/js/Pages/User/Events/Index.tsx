import UserLayout from '@/Layouts/UserLayout';
import { PageProps } from '@/types';
import { Link } from '@inertiajs/react';
import { FaChevronRight } from 'react-icons/fa';

interface UserEventSummary {
    id: number;
    title: string;
    description: string | null;
    batches_count: number;
}

interface IndexProps extends PageProps {
    events: UserEventSummary[];
}

export default function UserEventsIndex({ events = [] }: IndexProps) {
    return (
        <UserLayout>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 pb-4 border-b-2 border-gray-200">
                <div>
                    <h2 className="text-3xl font-bold text-primary">Events</h2>
                    <p className="text-gray-600 text-sm mt-2 max-w-2xl">
                        Pilih program di bawah, lalu di halaman berikutnya pilih <strong>kelas (batch)</strong> yang ingin Anda ikuti dengan tombol <strong>Daftar</strong>.
                    </p>
                </div>
                <Link
                    href="/events/history"
                    className="text-secondary font-semibold hover:underline text-sm sm:text-base"
                >
                    Riwayat kelas saya
                </Link>
            </div>

            {events.length === 0 ? (
                <div className="bg-white rounded-xl shadow-custom p-8 text-center text-gray-600">
                    Belum ada event yang dipublikasikan.
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2">
                    {events.map((ev) => (
                        <Link
                            key={ev.id}
                            href={`/events/${ev.id}`}
                            className="bg-white rounded-xl shadow-custom p-5 hover:shadow-lg transition-shadow border border-transparent hover:border-primary/20 flex items-start justify-between gap-3 group"
                        >
                            <div>
                                <h3 className="text-lg font-bold text-primary group-hover:underline">{ev.title}</h3>
                                {ev.description && (
                                    <p className="text-sm text-gray-600 mt-2 line-clamp-2">{ev.description}</p>
                                )}
                                <p className="text-sm text-gray-500 mt-3">{ev.batches_count} batch tersedia</p>
                            </div>
                            <FaChevronRight className="text-gray-400 mt-1 shrink-0 group-hover:text-primary" />
                        </Link>
                    ))}
                </div>
            )}
        </UserLayout>
    );
}
