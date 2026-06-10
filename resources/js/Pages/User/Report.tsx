import UserLayout from '@/Layouts/UserLayout';
import Pagination from '@/Components/Pagination';
import { PageProps, Booking, Paginated } from '@/types';
import { router } from '@inertiajs/react';
import { FaCalendarAlt } from 'react-icons/fa';
import { formatDateIndonesian } from '@/utils/dateFormatter';

interface ReportProps extends PageProps {
    bookings: Paginated<Booking>;
    stats?: {
        total_bookings: number;
        confirmed_bookings: number;
        cancelled_bookings: number;
        completed_bookings: number;
    };
    filters: {
        start_date: string;
        end_date: string;
        status: string;
    };
}

export default function Report({ bookings, stats, filters }: ReportProps) {
    const applyFilters = (overrides: Partial<ReportProps['filters']> = {}) => {
        router.get(
            '/report',
            {
                start_date: overrides.start_date ?? filters.start_date,
                end_date: overrides.end_date ?? filters.end_date,
                status: overrides.status ?? filters.status,
            },
            { preserveState: true, replace: true }
        );
    };

    const rows = bookings?.data ?? [];

    return (
        <UserLayout>
            <h2 className="text-2xl md:text-3xl font-bold text-primary mb-4 md:mb-6 pb-3 md:pb-4 border-b-2 border-gray-200">
                Laporan Booking Saya
            </h2>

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
                                <p className="text-xs md:text-sm text-gray-500 mb-1">Selesai</p>
                                <p className="text-xl md:text-2xl font-bold text-gray-600">{stats.completed_bookings}</p>
                            </div>
                            <FaCalendarAlt className="text-2xl md:text-3xl text-gray-400 opacity-20" />
                        </div>
                    </div>
                    <div className="bg-white rounded-xl shadow-custom p-4 md:p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs md:text-sm text-gray-500 mb-1">Dibatalkan</p>
                                <p className="text-xl md:text-2xl font-bold text-danger">{stats.cancelled_bookings}</p>
                            </div>
                            <FaCalendarAlt className="text-2xl md:text-3xl text-danger opacity-20" />
                        </div>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-xl shadow-custom p-4 md:p-6 mb-6 md:mb-8">
                <h4 className="text-lg md:text-xl font-bold text-primary mb-3 md:mb-4">Filter Laporan</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
                    <div>
                        <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-2">
                            Tanggal Mulai
                        </label>
                        <input
                            type="date"
                            value={filters.start_date}
                            onChange={(e) => applyFilters({ start_date: e.target.value })}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                    </div>
                    <div>
                        <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-2">
                            Tanggal Akhir
                        </label>
                        <input
                            type="date"
                            value={filters.end_date}
                            onChange={(e) => applyFilters({ end_date: e.target.value })}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                    </div>
                    <div>
                        <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-2">Status</label>
                        <select
                            value={filters.status}
                            onChange={(e) => applyFilters({ status: e.target.value })}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                            <option value="all">Semua Status</option>
                            <option value="confirmed">Dikonfirmasi</option>
                            <option value="pending">Menunggu</option>
                            <option value="cancelled">Dibatalkan</option>
                            <option value="completed">Selesai</option>
                        </select>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-custom p-4 md:p-6 overflow-hidden">
                <h4 className="text-lg md:text-xl font-bold text-primary mb-3 md:mb-4">
                    Riwayat Booking ({bookings?.total ?? 0})
                </h4>

                {rows.length > 0 ? (
                    <>
                        <div className="overflow-x-auto -mx-4 md:mx-0">
                            <table className="w-full min-w-[1200px]">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-3 md:px-4 py-2 md:py-3 text-left text-xs md:text-sm font-semibold text-gray-700">
                                            Tanggal
                                        </th>
                                        <th className="px-3 md:px-4 py-2 md:py-3 text-left text-xs md:text-sm font-semibold text-gray-700">
                                            Waktu
                                        </th>
                                        <th className="px-3 md:px-4 py-2 md:py-3 text-left text-xs md:text-sm font-semibold text-gray-700">
                                            Ruangan
                                        </th>
                                        <th className="px-3 md:px-4 py-2 md:py-3 text-left text-xs md:text-sm font-semibold text-gray-700">
                                            Judul & Detail
                                        </th>
                                        <th className="px-3 md:px-4 py-2 md:py-3 text-left text-xs md:text-sm font-semibold text-gray-700">
                                            Peserta
                                        </th>
                                        <th className="px-3 md:px-4 py-2 md:py-3 text-left text-xs md:text-sm font-semibold text-gray-700">
                                            Item Tambahan
                                        </th>
                                        <th className="px-3 md:px-4 py-2 md:py-3 text-left text-xs md:text-sm font-semibold text-gray-700">
                                            Status
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {rows.map((booking) => (
                                        <tr key={booking.id} className="hover:bg-gray-50">
                                            <td className="px-3 md:px-4 py-2 md:py-3 text-xs md:text-sm whitespace-nowrap">
                                                {formatDateIndonesian(booking.date)}
                                            </td>
                                            <td className="px-3 md:px-4 py-2 md:py-3 text-xs md:text-sm whitespace-nowrap">
                                                {booking.start_time} - {booking.end_time}
                                            </td>
                                            <td className="px-3 md:px-4 py-2 md:py-3 text-xs md:text-sm">
                                                {booking.room?.name}
                                            </td>
                                            <td className="px-3 md:px-4 py-2 md:py-3 text-xs md:text-sm">
                                                <div className="font-semibold mb-1">{booking.title}</div>
                                                {booking.booker_name && (
                                                    <div className="text-gray-600">Pemesan: {booking.booker_name}</div>
                                                )}
                                                {booking.department && (
                                                    <div className="text-gray-600">Dept: {booking.department}</div>
                                                )}
                                                {booking.description && (
                                                    <div className="text-gray-600 mt-1 italic">{booking.description}</div>
                                                )}
                                                {booking.remarks && (
                                                    <div className="text-gray-500 mt-1 text-xs">
                                                        Catatan: {booking.remarks}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-3 md:px-4 py-2 md:py-3 text-xs md:text-sm">
                                                {booking.participants_count && (
                                                    <div className="font-semibold mb-1">
                                                        {booking.participants_count} orang
                                                    </div>
                                                )}
                                                {booking.participants_list && (
                                                    <div className="text-gray-600 whitespace-pre-line max-w-xs">
                                                        {booking.participants_list}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-3 md:px-4 py-2 md:py-3 text-xs md:text-sm">
                                                {booking.additional_items && booking.additional_items.length > 0 ? (
                                                    <ul className="space-y-1">
                                                        {booking.additional_items.map((item) => (
                                                            <li key={item.id} className="text-gray-600">
                                                                • {item.item_name} ({item.quantity}x)
                                                                {item.notes && (
                                                                    <div className="text-xs text-gray-500 ml-3">
                                                                        → {item.notes}
                                                                    </div>
                                                                )}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                ) : (
                                                    <span className="text-gray-400">-</span>
                                                )}
                                            </td>
                                            <td className="px-3 md:px-4 py-2 md:py-3 text-xs md:text-sm">
                                                <span
                                                    className={`px-2 md:px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                                                        booking.status === 'confirmed'
                                                            ? 'bg-green-100 text-secondary'
                                                            : booking.status === 'pending'
                                                              ? 'bg-yellow-100 text-warning'
                                                              : booking.status === 'cancelled'
                                                                ? 'bg-red-100 text-danger'
                                                                : 'bg-gray-100 text-gray-700'
                                                    }`}
                                                >
                                                    {booking.status === 'confirmed'
                                                        ? 'Dikonfirmasi'
                                                        : booking.status === 'pending'
                                                          ? 'Menunggu'
                                                          : booking.status === 'cancelled'
                                                            ? 'Dibatalkan'
                                                            : 'Selesai'}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination paginator={bookings} />
                    </>
                ) : (
                    <div className="text-center py-8 md:py-12">
                        <p className="text-gray-500 text-sm md:text-base">
                            Tidak ada data booking yang sesuai dengan filter
                        </p>
                    </div>
                )}
            </div>
        </UserLayout>
    );
}
