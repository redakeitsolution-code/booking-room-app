import { PageProps } from '@/types';
import { formatClockInAppTimezone } from '@/utils/appTimezone';
import { usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { FaClock } from 'react-icons/fa';

export default function NavbarClock() {
    const { appTimezone = 'Asia/Jakarta', appTimezoneLabel = 'WIB' } = usePage<PageProps>().props as PageProps & {
        appTimezone?: string;
        appTimezoneLabel?: string;
    };

    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const id = window.setInterval(() => setNow(new Date()), 1000);

        return () => window.clearInterval(id);
    }, []);

    const time = formatClockInAppTimezone(now, appTimezone);

    return (
        <div
            className="hidden md:flex items-center gap-1.5 h-9 px-2.5 text-gray-600 shrink-0"
            title={`Waktu server · ${appTimezoneLabel}`}
        >
            <FaClock className="text-primary/60 text-[11px] shrink-0" aria-hidden />
            <span className="text-sm font-semibold text-gray-800 tabular-nums leading-none">{time}</span>
            <span className="text-[10px] font-medium text-gray-400 leading-none">{appTimezoneLabel}</span>
        </div>
    );
}
