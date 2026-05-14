import { useState } from 'react';
import UserLayout from '@/Layouts/UserLayout';
import Calendar from '@/Components/Calendar';
import Modal from '@/Components/Modal';
import { PageProps, Booking, Room, CalendarItem } from '@/types';
import { formatDateIndonesian } from '@/utils/dateFormatter';

interface CalendarPageProps extends PageProps {
    bookings: Booking[];
    calendarItems?: CalendarItem[];
    rooms: Room[];
}

export default function CalendarPage({ bookings = [], calendarItems, rooms = [] }: CalendarPageProps) {
    const [selectedItem, setSelectedItem] = useState<CalendarItem | null>(null);
    const [filterRoomId, setFilterRoomId] = useState<number | 'all'>('all');

    const items: CalendarItem[] =
        calendarItems && calendarItems.length > 0
            ? calendarItems
            : bookings.map((b) => ({ kind: 'booking' as const, booking: b }));

    const filteredItems = items.filter((item) => {
        if (item.kind === 'event') {
            return true;
        }
        if (filterRoomId === 'all') {
            return true;
        }
        return item.booking.room_id === filterRoomId;
    });

    const handleItemClick = (item: CalendarItem) => {
        setSelectedItem(item);
    };

    const selectedBooking = selectedItem?.kind === 'booking' ? selectedItem.booking : null;

    return (
        <UserLayout>
            <h2 className="text-3xl font-bold text-primary mb-6 pb-4 border-b-2 border-gray-200">
                Kalender Booking
            </h2>

            <div className="bg-white rounded-xl shadow-custom p-4 mb-6">
                <label className="block font-semibold text-gray-700 mb-2">Filter berdasarkan Ruangan:</label>
                <select
                    value={filterRoomId}
                    onChange={(e) => setFilterRoomId(e.target.value === 'all' ? 'all' : parseInt(e.target.value, 10))}
                    className="w-full md:w-64 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                >
                    <option value="all">Semua Ruangan</option>
                    {rooms.map((room) => (
                        <option key={room.id} value={room.id}>
                            {room.name}
                        </option>
                    ))}
                </select>
                <p className="text-xs text-gray-500 mt-2">
                    Event / kelas tetap ditampilkan saat filter ruangan aktif.
                </p>
            </div>

            <Calendar calendarItems={filteredItems} onItemClick={handleItemClick} />

            <div className="bg-white rounded-xl shadow-custom p-6 mt-6">
                <h4 className="font-semibold text-gray-700 mb-3">Keterangan:</h4>
                <div className="flex flex-wrap gap-4">
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-secondary rounded"></div>
                        <span className="text-sm text-gray-600">Booking dikonfirmasi / menunggu</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-danger rounded"></div>
                        <span className="text-sm text-gray-600">Booking dibatalkan</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-primary rounded"></div>
                        <span className="text-sm text-gray-600">Booking selesai</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-indigo-600 rounded"></div>
                        <span className="text-sm text-gray-600">Kelas event</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-warning rounded"></div>
                        <span className="text-sm text-gray-600">Event — daftar tunggu</span>
                    </div>
                </div>
            </div>

            {selectedBooking && (
                <Modal
                    show={!!selectedBooking}
                    onClose={() => setSelectedItem(null)}
                    title="Detail Booking"
                    maxWidth="xl"
                >
                    <div className="space-y-4">
                        <div>
                            <label className="font-semibold text-gray-700">User:</label>
                            <p className="text-gray-600">
                                {selectedBooking.user?.name}{' '}
                                {selectedBooking.user?.email
                                    ? `(${selectedBooking.user.email})`
                                    : selectedBooking.user?.personal_number
                                      ? `(${selectedBooking.user.personal_number})`
                                      : ''}
                            </p>
                        </div>
                        <div>
                            <label className="font-semibold text-gray-700">Ruangan:</label>
                            <p className="text-gray-600">{selectedBooking.room?.name}</p>
                        </div>
                        <div>
                            <label className="font-semibold text-gray-700">Judul:</label>
                            <p className="text-gray-600">{selectedBooking.title}</p>
                        </div>
                        <div>
                            <label className="font-semibold text-gray-700">Deskripsi:</label>
                            <p className="text-gray-600">{selectedBooking.description || '-'}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="font-semibold text-gray-700">Tanggal:</label>
                                <p className="text-gray-600">{formatDateIndonesian(selectedBooking.date)}</p>
                            </div>
                            <div>
                                <label className="font-semibold text-gray-700">Waktu:</label>
                                <p className="text-gray-600">
                                    {selectedBooking.start_time} - {selectedBooking.end_time}
                                </p>
                            </div>
                        </div>
                        <div>
                            <label className="font-semibold text-gray-700">Status:</label>
                            <p>
                                <span
                                    className={`inline-block mt-1 px-3 py-1 rounded-full text-xs font-semibold ${
                                        selectedBooking.status === 'confirmed'
                                            ? 'bg-green-100 text-secondary'
                                            : selectedBooking.status === 'pending'
                                              ? 'bg-yellow-100 text-warning'
                                              : selectedBooking.status === 'cancelled'
                                                ? 'bg-red-100 text-danger'
                                                : 'bg-gray-100 text-gray-700'
                                    }`}
                                >
                                    {selectedBooking.status === 'confirmed'
                                        ? 'Dikonfirmasi'
                                        : selectedBooking.status === 'pending'
                                          ? 'Menunggu'
                                          : selectedBooking.status === 'cancelled'
                                            ? 'Dibatalkan'
                                            : 'Selesai'}
                                </span>
                            </p>
                        </div>
                        <div>
                            <label className="font-semibold text-gray-700">Peserta:</label>
                            <p className="text-gray-600">{selectedBooking.participants || '-'}</p>
                        </div>
                        <div>
                            <label className="font-semibold text-gray-700">Tujuan:</label>
                            <p className="text-gray-600">{selectedBooking.purpose || '-'}</p>
                        </div>
                        {selectedBooking.additional_items && selectedBooking.additional_items.length > 0 && (
                            <div>
                                <label className="font-semibold text-gray-700 block mb-2">Item Tambahan:</label>
                                <ul className="list-disc list-inside space-y-1">
                                    {selectedBooking.additional_items.map((item) => (
                                        <li key={item.id} className="text-gray-600">
                                            {item.item_name} ({item.quantity}x) -{' '}
                                            {item.is_prepared ? '✓ Sudah disiapkan' : '⏳ Belum disiapkan'}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </Modal>
            )}

            {selectedItem?.kind === 'event' && (
                <Modal
                    show
                    onClose={() => setSelectedItem(null)}
                    title="Detail kelas event"
                    maxWidth="lg"
                >
                    <div className="space-y-3">
                        <p className="text-sm text-gray-500">{selectedItem.subtitle}</p>
                        <h3 className="text-xl font-bold text-primary">{selectedItem.title}</h3>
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
                                <span className="font-semibold">Status pendaftaran Anda: </span>
                                {selectedItem.enrollment_status === 'confirmed' ? 'Terkonfirmasi' : 'Daftar tunggu'}
                            </p>
                        )}
                    </div>
                </Modal>
            )}
        </UserLayout>
    );
}
