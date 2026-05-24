import { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import Modal from '@/Components/Modal';
import Pagination from '@/Components/Pagination';
import { PageProps, Booking, Paginated } from '@/types';
import { formatDateIndonesian } from '@/utils/dateFormatter';
import { router } from '@inertiajs/react';

interface RemarksProps extends PageProps {
    bookingsWithRemarks: Paginated<Booking>;
    filters: {
        filter: 'all' | 'pending' | 'prepared';
    };
}

export default function Remarks({ bookingsWithRemarks, filters }: RemarksProps) {
    const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

    const applyFilter = (filter: 'all' | 'pending' | 'prepared') => {
        router.get('/admin/remarks', { filter }, { preserveState: true, replace: true });
    };

    const rows = bookingsWithRemarks?.data ?? [];

    const getPendingItemsCount = (booking: Booking) => {
        return booking.additional_items?.filter(item => !item.is_prepared).length || 0;
    };

    return (
        <AdminLayout>
            <h2 className="text-2xl md:text-3xl font-bold text-primary mb-4 md:mb-6 pb-3 md:pb-4 border-b-2 border-gray-200">
                Permintaan Tambahan
            </h2>

            {/* Filter */}
            <div className="bg-white rounded-xl shadow-custom p-3 md:p-4 mb-4 md:mb-6">
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => applyFilter('all')}
                        className={`px-3 md:px-4 py-2 rounded-lg font-semibold text-sm md:text-base transition-colors ${
                            filters.filter === 'all'
                                ? 'bg-primary text-white'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                    >
                        Semua
                    </button>
                    <button
                        type="button"
                        onClick={() => applyFilter('pending')}
                        className={`px-3 md:px-4 py-2 rounded-lg font-semibold text-sm md:text-base transition-colors ${
                            filters.filter === 'pending'
                                ? 'bg-warning text-white'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                    >
                        Belum Disiapkan
                    </button>
                    <button
                        type="button"
                        onClick={() => applyFilter('prepared')}
                        className={`px-3 md:px-4 py-2 rounded-lg font-semibold text-sm md:text-base transition-colors ${
                            filters.filter === 'prepared'
                                ? 'bg-secondary text-white'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                    >
                        Sudah Disiapkan
                    </button>
                </div>
            </div>

            {/* Remarks Cards */}
            <div className="space-y-3 md:space-y-4">
                {rows.length > 0 ? (
                    rows.map((booking) => {
                        const pendingCount = getPendingItemsCount(booking);
                        const allPrepared = pendingCount === 0;

                        return (
                            <div
                                key={booking.id}
                                className={`bg-white rounded-xl shadow-custom p-4 md:p-6 border-l-4 ${
                                    allPrepared ? 'border-secondary' : 'border-warning'
                                }`}
                            >
                                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
                                    <div className="flex-1">
                                        <h3 className="text-lg md:text-xl font-bold text-primary mb-2">
                                            {booking.title}
                                        </h3>
                                        <div className="text-xs md:text-sm text-gray-600 space-y-1">
                                            <p>Ruangan: <span className="font-semibold">{booking.room?.name}</span></p>
                                            <p>User: <span className="font-semibold">{booking.user?.name}</span></p>
                                            <p>Tanggal: <span className="font-semibold">{formatDateIndonesian(booking.date)}</span></p>
                                            <p>Waktu: <span className="font-semibold">{booking.start_time} - {booking.end_time}</span></p>
                                        </div>
                                    </div>
                                    <div className="text-left sm:text-right">
                                        <span className={`inline-block px-3 md:px-4 py-2 rounded-full text-xs md:text-sm font-semibold ${
                                            allPrepared
                                                ? 'bg-green-100 text-secondary'
                                                : 'bg-orange-100 text-warning'
                                        }`}>
                                            {allPrepared ? '✓ Semua Disiapkan' : `⏳ ${pendingCount} Belum Disiapkan`}
                                        </span>
                                    </div>
                                </div>

                                {/* Additional Items List */}
                                <div className="bg-yellow-50 rounded-lg p-3 md:p-4">
                                    <h4 className="font-semibold text-gray-700 mb-2 md:mb-3 text-sm md:text-base">Item yang Diminta:</h4>
                                    <div className="space-y-2">
                                        {booking.additional_items?.map((item) => (
                                            <div
                                                key={item.id}
                                                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 bg-white p-3 rounded-lg"
                                            >
                                                <div className="flex-1">
                                                    <p className="font-semibold text-gray-800 text-sm md:text-base">
                                                        {item.item_name} <span className="text-gray-500">({item.quantity}x)</span>
                                                    </p>
                                                    {item.notes && (
                                                        <p className="text-xs md:text-sm text-gray-600 mt-1">Catatan: {item.notes}</p>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        onClick={() => {
                                                            router.post(`/admin/additional-items/${item.id}/toggle-prepared`, {}, {
                                                                preserveScroll: true,
                                                            });
                                                        }}
                                                        className={`px-3 py-1.5 rounded-full text-xs md:text-sm font-semibold transition-all hover:scale-105 active:scale-95 ${
                                                            item.is_prepared 
                                                                ? 'bg-green-100 text-secondary hover:bg-green-200' 
                                                                : 'bg-orange-100 text-warning hover:bg-orange-200'
                                                        }`}
                                                    >
                                                        {item.is_prepared ? '✓ Sudah Disiapkan' : '⏳ Belum Disiapkan'}
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <button
                                    onClick={() => setSelectedBooking(booking)}
                                    className="mt-3 md:mt-4 px-3 md:px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark text-xs md:text-sm font-semibold"
                                >
                                    Lihat Detail Booking
                                </button>
                            </div>
                        );
                    })
                ) : (
                    <div className="bg-white rounded-xl shadow-custom p-8 md:p-12 text-center">
                        <p className="text-gray-500 text-sm md:text-base">Tidak ada permintaan item tambahan</p>
                    </div>
                )}
            </div>

            <Pagination paginator={bookingsWithRemarks} />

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
                    </div>
                </Modal>
            )}
        </AdminLayout>
    );
}

