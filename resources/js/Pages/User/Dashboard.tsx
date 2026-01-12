import { useState } from 'react';
import UserLayout from '@/Layouts/UserLayout';
import StatsCard from '@/Components/StatsCard';
import Modal from '@/Components/Modal';
import { PageProps, Stats, Booking } from '@/types';
import { FaPlus, FaDoorOpen, FaCalendar } from 'react-icons/fa';
import { Link } from '@inertiajs/react';
import { formatDateIndonesian } from '@/utils/dateFormatter';

interface DashboardProps extends PageProps {
    stats: Stats;
    upcomingBookings: Booking[];
}

export default function Dashboard({ stats, upcomingBookings = [] }: DashboardProps) {
    const [showBookingModal, setShowBookingModal] = useState(false);

    return (
        <UserLayout>
            <h2 className="text-2xl md:text-3xl font-bold text-primary mb-4 md:mb-6 pb-3 md:pb-4 border-b-2 border-gray-200">
                Dashboard User
            </h2>

            {/* Stats Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6 mb-6 md:mb-8">
                <StatsCard
                    number={stats?.my_bookings || 0}
                    label="Booking Saya"
                    variant="primary"
                />
                <StatsCard
                    number={stats?.confirmed_bookings || 0}
                    label="Aktif"
                    variant="success"
                />
                <StatsCard
                    number={stats?.today_bookings || 0}
                    label="Hari Ini"
                    variant="warning"
                />
                <StatsCard
                    number={stats?.total_rooms || 0}
                    label="Ruangan Tersedia"
                    variant="danger"
                />
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-xl shadow-custom p-4 md:p-6 mb-6 md:mb-8">
                <h4 className="text-lg md:text-xl font-bold text-primary mb-3 md:mb-4">Aksi Cepat</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
                    <button
                        onClick={() => setShowBookingModal(true)}
                        className="flex items-center justify-center gap-2 bg-primary text-white py-2.5 md:py-3 rounded-lg text-sm md:text-base font-semibold hover:bg-primary-dark transition-all hover:scale-105 active:scale-95 shadow-md hover:shadow-lg"
                    >
                        <FaPlus className="text-sm md:text-base" />
                        <span className="hidden sm:inline">Booking Baru</span>
                        <span className="sm:hidden">Booking</span>
                    </button>
                    <Link
                        href="/rooms"
                        className="flex items-center justify-center gap-2 bg-secondary text-white py-2.5 md:py-3 rounded-lg text-sm md:text-base font-semibold hover:bg-green-600 transition-all hover:scale-105 active:scale-95 shadow-md hover:shadow-lg"
                    >
                        <FaDoorOpen className="text-sm md:text-base" />
                        <span className="hidden sm:inline">Lihat Ruangan</span>
                        <span className="sm:hidden">Ruangan</span>
                    </Link>
                    <Link
                        href="/calendar"
                        className="flex items-center justify-center gap-2 bg-warning text-white py-2.5 md:py-3 rounded-lg text-sm md:text-base font-semibold hover:bg-orange-600 transition-all hover:scale-105 active:scale-95 shadow-md hover:shadow-lg"
                    >
                        <FaCalendar className="text-sm md:text-base" />
                        <span className="hidden sm:inline">Lihat Kalender</span>
                        <span className="sm:hidden">Kalender</span>
                    </Link>
                </div>
            </div>

            {/* Upcoming Bookings */}
            <div className="bg-white rounded-xl shadow-custom p-4 md:p-6">
                <h4 className="text-lg md:text-xl font-bold text-primary mb-3 md:mb-4">Booking Mendatang</h4>
                
                {upcomingBookings.length > 0 ? (
                    <div className="overflow-x-auto -mx-4 md:mx-0">
                        <table className="w-full min-w-[600px]">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-3 md:px-4 py-2 md:py-3 text-left text-xs md:text-sm font-semibold text-gray-700">Ruangan</th>
                                    <th className="px-3 md:px-4 py-2 md:py-3 text-left text-xs md:text-sm font-semibold text-gray-700">Tanggal</th>
                                    <th className="px-3 md:px-4 py-2 md:py-3 text-left text-xs md:text-sm font-semibold text-gray-700">Waktu</th>
                                    <th className="px-3 md:px-4 py-2 md:py-3 text-left text-xs md:text-sm font-semibold text-gray-700">Judul</th>
                                    <th className="px-3 md:px-4 py-2 md:py-3 text-left text-xs md:text-sm font-semibold text-gray-700">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {upcomingBookings.map((booking) => (
                                    <tr key={booking.id} className="hover:bg-gray-50">
                                        <td className="px-3 md:px-4 py-2 md:py-3 text-xs md:text-sm">{booking.room?.name}</td>
                                        <td className="px-3 md:px-4 py-2 md:py-3 text-xs md:text-sm">{formatDateIndonesian(booking.date)}</td>
                                        <td className="px-3 md:px-4 py-2 md:py-3 text-xs md:text-sm whitespace-nowrap">{booking.start_time} - {booking.end_time}</td>
                                        <td className="px-3 md:px-4 py-2 md:py-3 text-xs md:text-sm">{booking.title}</td>
                                        <td className="px-3 md:px-4 py-2 md:py-3 text-xs md:text-sm">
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
                    <p className="text-gray-500 text-center py-8">Tidak ada booking mendatang</p>
                )}
            </div>

            {/* Booking Modal - Placeholder */}
            <Modal
                show={showBookingModal}
                onClose={() => setShowBookingModal(false)}
                title="Buat Booking Baru"
            >
                <p className="text-gray-600 mb-4">Form booking akan ditambahkan di sini</p>
                <button
                    onClick={() => setShowBookingModal(false)}
                    className="px-4 py-2 bg-gray-300 rounded-lg hover:bg-gray-400"
                >
                    Tutup
                </button>
            </Modal>
        </UserLayout>
    );
}

