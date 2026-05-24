import { useState } from 'react';
import UserLayout from '@/Layouts/UserLayout';
import Calendar from '@/Components/Calendar';
import Modal from '@/Components/Modal';
import { PageProps, CalendarItem } from '@/types';
import { Link } from '@inertiajs/react';
import { formatDateIndonesian } from '@/utils/dateFormatter';

interface EventCalendarItem extends CalendarItem {
    event_id?: number;
    classification?: string | null;
}

interface CalendarPageProps extends PageProps {
    calendarItems: EventCalendarItem[];
    canEnroll: boolean;
}

export default function UserEventsCalendar({ calendarItems = [], canEnroll = true }: CalendarPageProps) {
    const [selectedItem, setSelectedItem] = useState<EventCalendarItem | null>(null);

    const items = calendarItems.filter((i) => i.kind === 'event') as EventCalendarItem[];

    return (
        <UserLayout>
            <div className="mb-6 pb-4 border-b-2 border-gray-200 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <Link href="/events" className="text-sm text-primary font-semibold hover:underline">
                        ← Events
                    </Link>
                    <h2 className="text-3xl font-bold text-primary mt-1">Kalender Events</h2>
                    <p className="text-gray-600 text-sm mt-1">Jadwal kelas dan event yang tersedia.</p>
                </div>
            </div>

            <Calendar calendarItems={items} onItemClick={(item) => setSelectedItem(item as EventCalendarItem)} />

            <div className="bg-white rounded-xl shadow-custom p-6 mt-6">
                <h4 className="font-semibold text-gray-700 mb-3">Keterangan:</h4>
                <div className="flex flex-wrap gap-4">
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-indigo-600 rounded"></div>
                        <span className="text-sm text-gray-600">Kelas terdaftar</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-warning rounded"></div>
                        <span className="text-sm text-gray-600">Daftar tunggu</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-gray-400 rounded"></div>
                        <span className="text-sm text-gray-600">Event tersedia (belum terdaftar)</span>
                    </div>
                </div>
            </div>

            {selectedItem?.kind === 'event' && (
                <Modal show onClose={() => setSelectedItem(null)} title="Detail kelas event" maxWidth="lg">
                    <div className="space-y-3">
                        <p className="text-sm text-gray-500">{selectedItem.subtitle}</p>
                        <h3 className="text-xl font-bold text-primary">{selectedItem.title}</h3>
                        {selectedItem.classification && (
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                                {selectedItem.classification}
                            </span>
                        )}
                        {selectedItem.specialty && (
                            <p className="text-secondary font-medium">{selectedItem.specialty}</p>
                        )}
                        <p className="text-gray-700">
                            {formatDateIndonesian(selectedItem.date)} · {selectedItem.start_time} –{' '}
                            {selectedItem.end_time}
                            {selectedItem.sessions_count != null && (
                                <span className="text-gray-500"> | {selectedItem.sessions_count} sesi</span>
                            )}
                        </p>
                        {selectedItem.material && (
                            <div>
                                <span className="font-semibold text-gray-700">Materi: </span>
                                <span className="text-gray-600">{selectedItem.material}</span>
                            </div>
                        )}
                        {selectedItem.enrollment_status && (
                            <p className="text-sm">
                                <span className="font-semibold">Status: </span>
                                {selectedItem.enrollment_status === 'confirmed' ? 'Terkonfirmasi' : 'Daftar tunggu'}
                            </p>
                        )}
                        {selectedItem.event_id && (
                            <Link
                                href={`/events/${selectedItem.event_id}`}
                                className="inline-block mt-2 text-primary font-semibold hover:underline"
                            >
                                Lihat detail event →
                            </Link>
                        )}
                        {!selectedItem.enrollment_status && canEnroll && selectedItem.event_id && (
                            <p className="text-sm text-gray-500">Buka halaman event untuk mendaftar.</p>
                        )}
                    </div>
                </Modal>
            )}
        </UserLayout>
    );
}
