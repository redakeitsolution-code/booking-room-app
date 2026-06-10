import { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import Calendar from '@/Components/Calendar';
import Modal from '@/Components/Modal';
import { PageProps, CalendarItem } from '@/types';
import { Link } from '@inertiajs/react';
import { formatDateIndonesian } from '@/utils/dateFormatter';

interface EventCalendarItem extends CalendarItem {
    event_id?: number;
    classification?: string | null;
    phase?: string;
    event_status?: string;
}

interface CalendarPageProps extends PageProps {
    calendarItems: EventCalendarItem[];
}

export default function AdminEventsCalendar({ calendarItems = [] }: CalendarPageProps) {
    const [selectedItem, setSelectedItem] = useState<EventCalendarItem | null>(null);

    const items = calendarItems.filter((i) => i.kind === 'event') as EventCalendarItem[];

    return (
        <AdminLayout>
            <div className="mb-6 pb-4 border-b-2 border-gray-200 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <Link href="/admin/events" className="text-sm text-primary font-semibold hover:underline">
                        ← Kelola Events
                    </Link>
                    <h2 className="text-3xl font-bold text-primary mt-1">Kalender Events</h2>
                </div>
            </div>

            <Calendar calendarItems={items} onItemClick={(item) => setSelectedItem(item as EventCalendarItem)} />

            {selectedItem?.kind === 'event' && (
                <Modal show onClose={() => setSelectedItem(null)} title="Detail batch event" maxWidth="lg">
                    <div className="space-y-3">
                        <p className="text-sm text-gray-500">{selectedItem.subtitle}</p>
                        <h3 className="text-xl font-bold text-primary">{selectedItem.title}</h3>
                        {selectedItem.classification && (
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                                {selectedItem.classification}
                            </span>
                        )}
                        <p className="text-gray-700">
                            {formatDateIndonesian(selectedItem.date)} · {selectedItem.start_time} –{' '}
                            {selectedItem.end_time}
                        </p>
                        {selectedItem.confirmed_count != null && (
                            <p className="text-sm text-gray-600">
                                Peserta terkonfirmasi: {selectedItem.confirmed_count}
                                {!selectedItem.is_unlimited && selectedItem.max_participants != null && (
                                    <> / {selectedItem.max_participants}</>
                                )}
                            </p>
                        )}
                        {selectedItem.event_id && (
                            <Link
                                href={`/admin/events/${selectedItem.event_id}/edit`}
                                className="inline-block text-primary font-semibold hover:underline"
                            >
                                Edit event →
                            </Link>
                        )}
                    </div>
                </Modal>
            )}
        </AdminLayout>
    );
}
