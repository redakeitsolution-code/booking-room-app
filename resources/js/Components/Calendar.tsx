import { useState } from 'react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { Booking } from '@/types';

interface CalendarProps {
    bookings?: Booking[];
    onEventClick?: (booking: Booking) => void;
    onDateClick?: (date: Date) => void;
}

export default function Calendar({ bookings = [], onEventClick, onDateClick }: CalendarProps) {
    const [currentDate, setCurrentDate] = useState(new Date());

    const months = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];

    const daysOfWeek = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

    const getDaysInMonth = (date: Date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startingDayOfWeek = firstDay.getDay();

        const days = [];
        
        // Empty cells for days before month starts
        for (let i = 0; i < startingDayOfWeek; i++) {
            days.push(null);
        }
        
        // Days of the month
        for (let day = 1; day <= daysInMonth; day++) {
            days.push(new Date(year, month, day));
        }

        return days;
    };

    const getBookingsForDate = (date: Date | null) => {
        if (!date) return [];
        
        return bookings.filter(booking => {
            const bookingDate = new Date(booking.date);
            return bookingDate.toDateString() === date.toDateString();
        });
    };

    const previousMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
    };

    const nextMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
    };

    const days = getDaysInMonth(currentDate);

    return (
        <div className="bg-white rounded-xl shadow-custom p-5">
            {/* Calendar Header */}
            <div className="flex items-center justify-between mb-5">
                <h3 className="text-xl font-bold text-primary">
                    {months[currentDate.getMonth()]} {currentDate.getFullYear()}
                </h3>
                <div className="flex gap-2">
                    <button
                        onClick={previousMonth}
                        className="p-2 rounded-lg hover:bg-gray-100 text-primary"
                    >
                        <FaChevronLeft />
                    </button>
                    <button
                        onClick={nextMonth}
                        className="p-2 rounded-lg hover:bg-gray-100 text-primary"
                    >
                        <FaChevronRight />
                    </button>
                </div>
            </div>

            {/* Days of Week */}
            <div className="grid grid-cols-7 gap-2 mb-3 text-center font-semibold text-gray-600">
                {daysOfWeek.map(day => (
                    <div key={day} className="text-sm">
                        {day}
                    </div>
                ))}
            </div>

            {/* Calendar Days */}
            <div className="grid grid-cols-7 gap-2">
                {days.map((date, index) => {
                    const dayBookings = getBookingsForDate(date);
                    const isEmpty = date === null;

                    return (
                        <div
                            key={index}
                            className={`min-h-[100px] border rounded-lg p-2 overflow-y-auto transition-colors ${
                                isEmpty
                                    ? 'bg-gray-50 border-dashed'
                                    : 'bg-white hover:bg-gray-50 cursor-pointer'
                            }`}
                            onClick={() => date && onDateClick?.(date)}
                        >
                            {!isEmpty && (
                                <>
                                    <div className="font-semibold text-sm mb-1">
                                        {date?.getDate()}
                                    </div>
                                    {dayBookings.map((booking, idx) => (
                                        <div
                                            key={idx}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onEventClick?.(booking);
                                            }}
                                            className={`text-xs px-2 py-1 rounded mb-1 text-white cursor-pointer ${
                                                booking.status === 'confirmed' || booking.status === 'pending'
                                                    ? 'bg-secondary'
                                                    : booking.status === 'cancelled'
                                                    ? 'bg-danger'
                                                    : 'bg-primary'
                                            }`}
                                        >
                                            {booking.start_time} - {booking.room?.name}
                                        </div>
                                    ))}
                                </>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

