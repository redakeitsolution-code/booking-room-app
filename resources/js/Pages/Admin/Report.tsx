import { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { PageProps, Booking } from '@/types';
import { FaFileExport, FaCalendarAlt, FaDoorOpen, FaUsers } from 'react-icons/fa';

interface ReportProps extends PageProps {
    bookings?: Booking[];
    stats?: {
        total_bookings: number;
        total_rooms: number;
        total_users: number;
        completed_bookings: number;
        cancelled_bookings: number;
        confirmed_bookings: number;
    };
}

export default function Report({ bookings = [], stats }: ReportProps) {
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [filterRoom, setFilterRoom] = useState('all');

    // Get unique rooms from bookings
    const rooms = Array.from(new Set(bookings.map(b => b.room?.name).filter(Boolean)));

    const filteredBookings = bookings.filter(booking => {
        let match = true;
        
        if (startDate && booking.date < startDate) match = false;
        if (endDate && booking.date > endDate) match = false;
        if (filterStatus !== 'all' && booking.status !== filterStatus) match = false;
        if (filterRoom !== 'all' && booking.room?.name !== filterRoom) match = false;
        
        return match;
    });

    const handleExport = () => {
        // Simple CSV export
        const csvContent = [
            ['Tanggal', 'Ruangan', 'Judul', 'User', 'Waktu Mulai', 'Waktu Selesai', 'Status'].join(','),
            ...filteredBookings.map(b => [
                b.date,
                b.room?.name || '',
                b.title,
                b.user?.name || '',
                b.start_time,
                b.end_time,
                b.status
            ].join(','))
        ].join('\n');
        
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `laporan-booking-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
    };

    return (
        <AdminLayout>
            <h2 className="text-2xl md:text-3xl font-bold text-primary mb-4 md:mb-6 pb-3 md:pb-4 border-b-2 border-gray-200">
                Laporan Booking
            </h2>

            {/* Summary Stats */}
            {stats && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6 mb-6 md:mb-8">
                    <div className="bg-white rounded-xl shadow-custom p-4 md:p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs md:text-sm text-gray-500 mb-1">Total Booking</p>
                                <p className="text-xl md:text-2xl font-bold text-primary">{stats.total_bookings}</p>
                            </div>
                            <FaCalendarAlt className="text-2xl md:text-3xl text-primary opacity-20" />
                        </div>
                    </div>
                    <div className="bg-white rounded-xl shadow-custom p-4 md:p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs md:text-sm text-gray-500 mb-1">Dikonfirmasi</p>
                                <p className="text-xl md:text-2xl font-bold text-secondary">{stats.confirmed_bookings}</p>
                            </div>
                            <FaCalendarAlt className="text-2xl md:text-3xl text-secondary opacity-20" />
                        </div>
                    </div>
                    <div className="bg-white rounded-xl shadow-custom p-4 md:p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs md:text-sm text-gray-500 mb-1">Total Ruangan</p>
                                <p className="text-xl md:text-2xl font-bold text-warning">{stats.total_rooms}</p>
                            </div>
                            <FaDoorOpen className="text-2xl md:text-3xl text-warning opacity-20" />
                        </div>
                    </div>
                    <div className="bg-white rounded-xl shadow-custom p-4 md:p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs md:text-sm text-gray-500 mb-1">Total User</p>
                                <p className="text-xl md:text-2xl font-bold text-danger">{stats.total_users}</p>
                            </div>
                            <FaUsers className="text-2xl md:text-3xl text-danger opacity-20" />
                        </div>
                    </div>
                </div>
            )}

            {/* Filters */}
            <div className="bg-white rounded-xl shadow-custom p-4 md:p-6 mb-6 md:mb-8">
                <h4 className="text-lg md:text-xl font-bold text-primary mb-3 md:mb-4">Filter Laporan</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                    <div>
                        <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-2">
                            Tanggal Mulai
                        </label>
                        <input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                    </div>
                    <div>
                        <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-2">
                            Tanggal Akhir
                        </label>
                        <input
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                    </div>
                    <div>
                        <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-2">
                            Status
                        </label>
                        <select
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                            <option value="all">Semua Status</option>
                            <option value="confirmed">Dikonfirmasi</option>
                            <option value="pending">Menunggu</option>
                            <option value="cancelled">Dibatalkan</option>
                            <option value="completed">Selesai</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-2">
                            Ruangan
                        </label>
                        <select
                            value={filterRoom}
                            onChange={(e) => setFilterRoom(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                            <option value="all">Semua Ruangan</option>
                            {rooms.map((room, idx) => (
                                <option key={idx} value={room}>{room}</option>
                            ))}
                        </select>
                    </div>
                </div>
                <div className="mt-4 flex justify-end">
                    <button
                        onClick={handleExport}
                        className="flex items-center gap-2 bg-secondary text-white px-4 md:px-6 py-2 md:py-3 rounded-lg text-sm md:text-base font-semibold hover:bg-green-600 transition-all hover:scale-105 active:scale-95 shadow-md hover:shadow-lg"
                    >
                        <FaFileExport />
                        <span>Export ke CSV</span>
                    </button>
                </div>
            </div>

            {/* Data Table */}
            <div className="bg-white rounded-xl shadow-custom p-4 md:p-6">
                <h4 className="text-lg md:text-xl font-bold text-primary mb-3 md:mb-4">
                    Data Booking ({filteredBookings.length})
                </h4>
                
                {filteredBookings.length > 0 ? (
                    <div className="overflow-x-auto -mx-4 md:mx-0">
                        <table className="w-full min-w-[800px]">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-3 md:px-4 py-2 md:py-3 text-left text-xs md:text-sm font-semibold text-gray-700">Tanggal</th>
                                    <th className="px-3 md:px-4 py-2 md:py-3 text-left text-xs md:text-sm font-semibold text-gray-700">Ruangan</th>
                                    <th className="px-3 md:px-4 py-2 md:py-3 text-left text-xs md:text-sm font-semibold text-gray-700">Judul</th>
                                    <th className="px-3 md:px-4 py-2 md:py-3 text-left text-xs md:text-sm font-semibold text-gray-700">User</th>
                                    <th className="px-3 md:px-4 py-2 md:py-3 text-left text-xs md:text-sm font-semibold text-gray-700">Waktu</th>
                                    <th className="px-3 md:px-4 py-2 md:py-3 text-left text-xs md:text-sm font-semibold text-gray-700">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {filteredBookings.map((booking) => (
                                    <tr key={booking.id} className="hover:bg-gray-50">
                                        <td className="px-3 md:px-4 py-2 md:py-3 text-xs md:text-sm">{booking.date}</td>
                                        <td className="px-3 md:px-4 py-2 md:py-3 text-xs md:text-sm">{booking.room?.name}</td>
                                        <td className="px-3 md:px-4 py-2 md:py-3 text-xs md:text-sm">{booking.title}</td>
                                        <td className="px-3 md:px-4 py-2 md:py-3 text-xs md:text-sm">{booking.user?.name}</td>
                                        <td className="px-3 md:px-4 py-2 md:py-3 text-xs md:text-sm whitespace-nowrap">
                                            {booking.start_time} - {booking.end_time}
                                        </td>
                                        <td className="px-3 md:px-4 py-2 md:py-3 text-xs md:text-sm">
                                            <span className={`px-2 md:px-3 py-1 rounded-full text-xs font-semibold ${
                                                booking.status === 'confirmed' ? 'bg-green-100 text-secondary' :
                                                booking.status === 'pending' ? 'bg-yellow-100 text-warning' :
                                                booking.status === 'cancelled' ? 'bg-red-100 text-danger' :
                                                'bg-gray-100 text-gray-700'
                                            }`}>
                                                {booking.status === 'confirmed' ? 'Dikonfirmasi' :
                                                 booking.status === 'pending' ? 'Menunggu' :
                                                 booking.status === 'cancelled' ? 'Dibatalkan' :
                                                 'Selesai'}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="text-center py-8 md:py-12">
                        <p className="text-gray-500 text-sm md:text-base">Tidak ada data booking yang sesuai dengan filter</p>
                    </div>
                )}
            </div>
        </AdminLayout>
    );
}

