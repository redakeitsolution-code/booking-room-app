import { useState } from 'react';
import UserLayout from '@/Layouts/UserLayout';
import Calendar from '@/Components/Calendar';
import Modal from '@/Components/Modal';
import { PageProps, Booking } from '@/types';
import { formatDateIndonesian } from '@/utils/dateFormatter';

interface CalendarPageProps extends PageProps {
    bookings: Booking[];
}

export default function CalendarPage({ bookings = [] }: CalendarPageProps) {
    const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const [showBookingModal, setShowBookingModal] = useState(false);

    const handleEventClick = (booking: Booking) => {
        setSelectedBooking(booking);
    };

    const handleDateClick = (date: Date) => {
        setSelectedDate(date);
        setShowBookingModal(true);
    };

    return (
        <UserLayout>
            <h2 className="text-3xl font-bold text-primary mb-6 pb-4 border-b-2 border-gray-200">
                Kalender Booking
            </h2>

            <Calendar
                bookings={bookings}
                onEventClick={handleEventClick}
                onDateClick={handleDateClick}
            />

            {/* Booking Detail Modal */}
            {selectedBooking && (
                <Modal
                    show={!!selectedBooking}
                    onClose={() => setSelectedBooking(null)}
                    title="Detail Booking"
                    maxWidth="xl"
                >
                    <div className="space-y-4">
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
                                <p className="text-gray-600">{selectedBooking.start_time} - {selectedBooking.end_time}</p>
                            </div>
                        </div>
                        <div>
                            <label className="font-semibold text-gray-700">Status:</label>
                            <p>
                                <span className={`inline-block mt-1 px-3 py-1 rounded-full text-xs font-semibold ${
                                    selectedBooking.status === 'confirmed' ? 'bg-green-100 text-secondary' :
                                    selectedBooking.status === 'pending' ? 'bg-yellow-100 text-warning' :
                                    selectedBooking.status === 'cancelled' ? 'bg-red-100 text-danger' :
                                    'bg-gray-100 text-gray-700'
                                }`}>
                                    {selectedBooking.status === 'confirmed' ? 'Dikonfirmasi' :
                                     selectedBooking.status === 'pending' ? 'Menunggu' :
                                     selectedBooking.status === 'cancelled' ? 'Dibatalkan' :
                                     'Selesai'}
                                </span>
                            </p>
                        </div>
                    </div>
                </Modal>
            )}

            {/* New Booking Modal */}
            <Modal
                show={showBookingModal}
                onClose={() => {
                    setShowBookingModal(false);
                    setSelectedDate(null);
                }}
                title={`Buat Booking - ${selectedDate?.toLocaleDateString('id-ID')}`}
            >
                <p className="text-gray-600 mb-4">Form booking untuk tanggal ini akan ditambahkan di sini</p>
                <button
                    onClick={() => {
                        setShowBookingModal(false);
                        setSelectedDate(null);
                    }}
                    className="px-4 py-2 bg-gray-300 rounded-lg hover:bg-gray-400"
                >
                    Tutup
                </button>
            </Modal>
        </UserLayout>
    );
}

