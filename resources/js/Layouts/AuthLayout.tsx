import { ReactNode } from 'react';
import { FaCalendar, FaCalendarCheck, FaClipboardList, FaDoorOpen } from 'react-icons/fa';

interface AuthLayoutProps {
    children: ReactNode;
}

const highlights = [
    { icon: FaDoorOpen, text: 'Booking ruangan meeting' },
    { icon: FaCalendar, text: 'Kalender & jadwal terpadu' },
    { icon: FaClipboardList, text: 'Program events & kelas' },
];

export default function AuthLayout({ children }: AuthLayoutProps) {
    return (
        <div className="min-h-screen flex flex-col lg:flex-row bg-light-bg">
            {/* Panel brand — desktop */}
            <aside className="hidden lg:flex lg:w-[42%] xl:w-[45%] flex-col justify-between bg-primary text-white p-10 xl:p-14">
                <div>
                    <div className="flex items-center gap-3">
                        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
                            <FaCalendarCheck className="text-2xl" />
                        </span>
                        <div>
                            <p className="text-xl font-bold leading-tight">RFG Group</p>
                            <p className="text-sm text-white/80 font-medium">Booking Room</p>
                        </div>
                    </div>
                    <p className="mt-10 text-lg font-medium text-white/95 leading-relaxed max-w-sm">
                        Satu pintu untuk mengelola ruangan, booking, dan kegiatan events internal.
                    </p>
                </div>

                <ul className="space-y-4 mt-8">
                    {highlights.map(({ icon: Icon, text }) => (
                        <li key={text} className="flex items-center gap-3 text-white/90">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10">
                                <Icon className="text-sm" />
                            </span>
                            <span className="text-sm font-medium">{text}</span>
                        </li>
                    ))}
                </ul>

                <p className="text-xs text-white/50 mt-10">© {new Date().getFullYear()} RFG Group</p>
            </aside>

            {/* Form area */}
            <main className="flex-1 flex flex-col min-h-screen lg:min-h-0">
                <div className="lg:hidden flex items-center justify-center gap-2 pt-8 pb-4 px-4">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <FaCalendarCheck className="text-xl" />
                    </span>
                    <div className="text-center">
                        <p className="font-bold text-primary text-lg">RFG Group</p>
                        <p className="text-xs text-gray-500">Booking Room</p>
                    </div>
                </div>

                <div className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-10">{children}</div>
            </main>
        </div>
    );
}
