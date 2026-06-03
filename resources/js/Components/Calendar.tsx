import { useState } from 'react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { Booking, CalendarItem } from '@/types';
import { dateToCalendarYmd, toCalendarYmd } from '@/utils/dateFormatter';

interface CalendarProps {
    calendarItems?: CalendarItem[];
    /** @deprecated Gunakan calendarItems */
    bookings?: Booking[];
    onItemClick?: (item: CalendarItem) => void;
    /** @deprecated Gunakan onItemClick */
    onEventClick?: (booking: Booking) => void;
    onDateClick?: (date: Date) => void;
}

function normalizeItems(calendarItems: CalendarItem[] | undefined, bookings: Booking[] | undefined): CalendarItem[] {
    if (calendarItems && calendarItems.length > 0) {
        return calendarItems;
    }
    return (bookings ?? []).map((booking) => ({ kind: 'booking' as const, booking }));
}

export default function Calendar({
    calendarItems,
    bookings = [],
    onItemClick,
    onEventClick,
    onDateClick,
}: CalendarProps) {
    const [currentDate, setCurrentDate] = useState(new Date());
    const items = normalizeItems(calendarItems, bookings);

    const months = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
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

        for (let i = 0; i < startingDayOfWeek; i++) {
            days.push(null);
        }

        for (let day = 1; day <= daysInMonth; day++) {
            days.push(new Date(year, month, day));
        }

        return days;
    };

    const getItemsForDate = (date: Date | null) => {
        if (!date) return [];

        const cellYmd = dateToCalendarYmd(date);

        return items.filter((item) => {
            const dateStr = item.kind === 'booking' ? item.booking.date : item.date;
            const itemYmd = toCalendarYmd(dateStr);
            return itemYmd === cellYmd;
        });
    };

    const chipClass = (item: CalendarItem): string => {
        if (item.kind === 'booking') {
            const booking = item.booking;
            if (booking.status === 'confirmed' || booking.status === 'pending') {
                return 'bg-secondary';
            }
            if (booking.status === 'cancelled') {
                return 'bg-danger';
            }
            return 'bg-primary';
        }
        if (
            item.is_enrolled === true ||
            item.enrollment_status === 'confirmed' ||
            item.enrollment_id != null
        ) {
            return 'bg-indigo-600';
        }
        return 'bg-gray-400';
    };

    const chipLabel = (item: CalendarItem): string => {
        if (item.kind === 'booking') {
            const b = item.booking;
            return `${b.start_time} · ${b.room?.name ?? 'Ruangan'}`;
        }
        return `${item.start_time} · ${item.title}`;
    };

    const handleChipClick = (e: React.MouseEvent, item: CalendarItem) => {
        e.stopPropagation();
        if (onItemClick) {
            onItemClick(item);
        } else if (item.kind === 'booking' && onEventClick) {
            onEventClick(item.booking);
        }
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
            <div className="flex items-center justify-between mb-5">
                <h3 className="text-xl font-bold text-primary">
                    {months[currentDate.getMonth()]} {currentDate.getFullYear()}
                </h3>
                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={previousMonth}
                        className="p-2 rounded-lg hover:bg-gray-100 text-primary"
                    >
                        <FaChevronLeft />
                    </button>
                    <button
                        type="button"
                        onClick={nextMonth}
                        className="p-2 rounded-lg hover:bg-gray-100 text-primary"
                    >
                        <FaChevronRight />
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-7 gap-2 mb-3 text-center font-semibold text-gray-600">
                {daysOfWeek.map((day) => (
                    <div key={day} className="text-sm">
                        {day}
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
                {days.map((date, index) => {
                    const dayItems = getItemsForDate(date);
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
                                    <div className="font-semibold text-sm mb-1">{date?.getDate()}</div>
                                    {dayItems.map((item) => (
                                        <div
                                            key={item.kind === 'booking' ? `b-${item.booking.id}` : item.calendar_key}
                                            onClick={(e) => handleChipClick(e, item)}
                                            className={`text-xs px-2 py-1 rounded mb-1 text-white cursor-pointer ${chipClass(item)}`}
                                        >
                                            {chipLabel(item)}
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
