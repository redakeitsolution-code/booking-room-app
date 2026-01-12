import { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import Modal from '@/Components/Modal';
import ConfirmDialog from '@/Components/ConfirmDialog';
import { PageProps, Booking } from '@/types';
import { router } from '@inertiajs/react';
import { FaFilter } from 'react-icons/fa';
import { formatDateIndonesian } from '@/utils/dateFormatter';

interface AllBookingsProps extends PageProps {
    bookings: Booking[];
}

export default function AllBookings({ bookings = [] }: AllBookingsProps) {
    const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
    const [filterStatus, setFilterStatus] = useState<string>('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [showCancelConfirm, setShowCancelConfirm] = useState(false);
    const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);

    const filteredBookings = bookings.filter(booking => {
        const matchesStatus = filterStatus === 'all' || booking.status === filterStatus;
        const matchesSearch = 
            booking.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            booking.room?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            booking.user?.name.toLowerCase().includes(searchTerm.toLowerCase());
        
        return matchesStatus && matchesSearch;
    });

    const handleCancelBooking = (booking: Booking) => {
        setBookingToCancel(booking);
        setShowCancelConfirm(true);
    };

    const confirmCancelBooking = () => {
        if (bookingToCancel) {
            router.post(`/admin/bookings/${bookingToCancel.id}/cancel`, {}, {
                preserveScroll: true,
            });
        }
        setShowCancelConfirm(false);
        setBookingToCancel(null);
    };

    return (
        <AdminLayout>
            <h2 className="text-3xl font-bold text-primary mb-6 pb-4 border-b-2 border-gray-200">
                Semua Booking
            </h2>

            {/* Filters */}
            <div className="bg-white rounded-xl shadow-custom p-4 mb-6 space-y-4">
                <div className="flex items-center gap-2">
                    <FaFilter className="text-gray-500" />
                    <span className="font-semibold text-gray-700">Filter:</span>
                </div>
                
                {/* Search */}
                <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Cari berdasarkan judul, ruangan, atau nama user..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />

                {/* Status Filter */}
                <div className="flex flex-wrap gap-2">
                    <button
                        onClick={() => setFilterStatus('all')}
                        className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                            filterStatus === 'all'
                                ? 'bg-primary text-white'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                    >
                        Semua
                    </button>
                    <button
                        onClick={() => setFilterStatus('confirmed')}
                        className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                            filterStatus === 'confirmed'
                                ? 'bg-secondary text-white'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                    >
                        Dikonfirmasi
                    </button>
                    <button
                        onClick={() => setFilterStatus('cancelled')}
                        className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                            filterStatus === 'cancelled'
                                ? 'bg-danger text-white'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                    >
                        Dibatalkan
                    </button>
                    <button
                        onClick={() => setFilterStatus('completed')}
                        className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                            filterStatus === 'completed'
                                ? 'bg-gray-600 text-white'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                    >
                        Selesai
                    </button>
                </div>
            </div>

            {/* Bookings Table */}
            <div className="bg-white rounded-xl shadow-custom overflow-hidden">
                {filteredBookings.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">User</th>
                                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Ruangan</th>
                                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Tanggal</th>
                                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Waktu</th>
                                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Judul</th>
                                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Status</th>
                                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {filteredBookings.map((booking) => (
                                    <tr key={booking.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4">{booking.user?.name}</td>
                                        <td className="px-6 py-4">{booking.room?.name}</td>
                                        <td className="px-6 py-4">{formatDateIndonesian(booking.date)}</td>
                                        <td className="px-6 py-4">{booking.start_time} - {booking.end_time}</td>
                                        <td className="px-6 py-4">{booking.title}</td>
                                        <td className="px-6 py-4">
                                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                                booking.status === 'confirmed' ? 'bg-green-100 text-secondary' :
                                                booking.status === 'cancelled' ? 'bg-red-100 text-danger' :
                                                'bg-gray-100 text-gray-700'
                                            }`}>
                                                {booking.status === 'confirmed' ? 'Aktif' :
                                                 booking.status === 'cancelled' ? 'Dibatalkan' :
                                                 'Selesai'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => setSelectedBooking(booking)}
                                                    className="px-3 py-1 bg-primary text-white text-sm rounded-lg hover:bg-primary-dark transition-all hover:scale-105 active:scale-95"
                                                >
                                                    Detail
                                                </button>
                                                {booking.status !== 'cancelled' && booking.status !== 'completed' && (
                                                    <button
                                                        onClick={() => handleCancelBooking(booking)}
                                                        className="px-3 py-1 bg-danger text-white text-sm rounded-lg hover:bg-red-600 transition-all hover:scale-105 active:scale-95"
                                                    >
                                                        Batal
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="text-gray-500 text-center py-12">Tidak ada booking ditemukan</p>
                )}
            </div>

            {/* Detail Modal */}
            {selectedBooking && (
                <Modal
                    show={!!selectedBooking}
                    onClose={() => setSelectedBooking(null)}
                    title="Detail Booking"
                    maxWidth="xl"
                >
                    <div className="space-y-4">
                        <div>
                            <label className="font-semibold text-gray-700">User:</label>
                            <p className="text-gray-600">{selectedBooking.user?.name} ({selectedBooking.user?.email})</p>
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
                                <p className="text-gray-600">{selectedBooking.start_time} - {selectedBooking.end_time}</p>
                            </div>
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
                                            {item.item_name} ({item.quantity}x) - {item.is_prepared ? '✓ Sudah disiapkan' : '⏳ Belum disiapkan'}
                                            {item.notes && <span className="text-sm text-gray-500"> - {item.notes}</span>}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </Modal>
            )}

            <ConfirmDialog
                show={showCancelConfirm}
                title="Batalkan Booking"
                message={bookingToCancel ? `Apakah Anda yakin ingin membatalkan booking ini?\n\nDetail Booking:\n• Ruangan: ${bookingToCancel.room?.name}\n• Tanggal: ${formatDateIndonesian(bookingToCancel.date)}\n• Waktu: ${bookingToCancel.start_time} - ${bookingToCancel.end_time}\n• Oleh: ${bookingToCancel.user?.name}\n\nSetelah dibatalkan, booking tidak dapat dikembalikan.` : ''}
                confirmText="Ya, Batalkan"
                cancelText="Tidak"
                onConfirm={confirmCancelBooking}
                onCancel={() => {
                    setShowCancelConfirm(false);
                    setBookingToCancel(null);
                }}
                type="warning"
            />
        </AdminLayout>
    );
}

