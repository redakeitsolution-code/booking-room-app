import AdminLayout from '@/Layouts/AdminLayout';
import StatsCard from '@/Components/StatsCard';
import { PageProps, Stats, Booking } from '@/types';
import { formatDateIndonesian } from '@/utils/dateFormatter';

interface AdminDashboardProps extends PageProps {
    stats: Stats;
    recentBookings: Booking[];
}

export default function Dashboard({ stats, recentBookings = [] }: AdminDashboardProps) {
    return (
        <AdminLayout>
            <h2 className="text-3xl font-bold text-primary mb-6 pb-4 border-b-2 border-gray-200">
                Dashboard Admin
            </h2>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <StatsCard
                    number={stats?.total_bookings || 0}
                    label="Total Booking"
                    variant="primary"
                />
                <StatsCard
                    number={stats?.active_bookings || 0}
                    label="Booking Aktif"
                    variant="success"
                />
                <StatsCard
                    number={stats?.pending_remarks || 0}
                    label="Belum Disiapkan"
                    variant="warning"
                />
                <StatsCard
                    number={stats?.available_rooms ?? stats?.total_rooms ?? 0}
                    label="Ruangan Tersedia"
                    variant="danger"
                />
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-xl shadow-custom p-6 mb-8">
                <h4 className="text-xl font-bold text-primary mb-4">Informasi Sistem</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 bg-blue-50 rounded-lg">
                        <h5 className="font-semibold text-primary mb-2">Total Booking Hari Ini</h5>
                        <p className="text-2xl font-bold text-primary">{stats?.today_bookings || 0}</p>
                    </div>
                    <div className="p-4 bg-green-50 rounded-lg">
                        <h5 className="font-semibold text-secondary mb-2">Booking Dikonfirmasi</h5>
                        <p className="text-2xl font-bold text-secondary">{stats?.confirmed_bookings || 0}</p>
                    </div>
                    <div className="p-4 bg-orange-50 rounded-lg">
                        <h5 className="font-semibold text-warning mb-2">Menunggu Konfirmasi</h5>
                        <p className="text-2xl font-bold text-warning">
                            {stats?.pending_bookings || 0}
                        </p>
                    </div>
                </div>
            </div>

            {/* Recent Bookings */}
            <div className="bg-white rounded-xl shadow-custom p-6">
                <h4 className="text-xl font-bold text-primary mb-4">Booking Terbaru</h4>
                
                {recentBookings.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[900px]">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">User</th>
                                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Ruangan</th>
                                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Tanggal</th>
                                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Waktu</th>
                                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Judul</th>
                                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {recentBookings.map((booking) => (
                                    <tr key={booking.id} className="hover:bg-gray-50">
                                        <td className="px-4 py-3 text-sm">{booking.user?.name}</td>
                                        <td className="px-4 py-3 text-sm">{booking.room?.name}</td>
                                        <td className="px-4 py-3 text-sm">{formatDateIndonesian(booking.date)}</td>
                                        <td className="px-4 py-3 text-sm">{booking.start_time} - {booking.end_time}</td>
                                        <td className="px-4 py-3 text-sm">{booking.title}</td>
                                        <td className="px-4 py-3 text-sm">
                                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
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
                    <p className="text-gray-500 text-center py-8">Tidak ada booking terbaru</p>
                )}
            </div>
        </AdminLayout>
    );
}

