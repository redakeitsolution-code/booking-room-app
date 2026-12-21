import { Link, usePage } from '@inertiajs/react';
import {
    FaTachometerAlt,
    FaCalendarAlt,
    FaStickyNote,
    FaDoorOpen,
    FaCalendar,
    FaUsers,
    FaTimes,
    FaFileAlt,
    FaClipboardList,
    FaBuilding,
    FaTicketAlt,
    FaCalendarCheck,
    FaChartBar,
    FaBolt,
} from 'react-icons/fa';
import { useEffect } from 'react';

export interface SidebarMenuItem {
    icon: string;
    text: string;
    page: string;
    href: string;
    /** Angka kecil di kanan menu (misal jumlah request Pending). Disembunyikan bila 0/kosong. */
    badge?: number | null;
}

export interface SidebarMenuGroup {
    label: string;
    items: SidebarMenuItem[];
}

interface SidebarProps {
    /** Menu bertingkat dengan label grup */
    groups?: SidebarMenuGroup[];
    /** Daftar datar (fallback, tanpa grup) */
    items?: SidebarMenuItem[];
    isOpen?: boolean;
    onClose?: () => void;
}

const iconMap: Record<string, typeof FaTachometerAlt> = {
    'tachometer-alt': FaTachometerAlt,
    'calendar-alt': FaCalendarAlt,
    'sticky-note': FaStickyNote,
    'door-open': FaDoorOpen,
    calendar: FaCalendar,
    users: FaUsers,
    'file-alt': FaFileAlt,
    'clipboard-list': FaClipboardList,
    building: FaBuilding,
    ticket: FaTicketAlt,
    'calendar-check': FaCalendarCheck,
    'chart-bar': FaChartBar,
    bolt: FaBolt,
};

function normalizeGroups(groups?: SidebarMenuGroup[], items?: SidebarMenuItem[]): SidebarMenuGroup[] {
    if (groups && groups.length > 0) {
        return groups.filter((g) => g.items.length > 0);
    }
    if (items && items.length > 0) {
        return [{ label: 'Menu', items }];
    }
    return [];
}

export default function Sidebar({ groups, items, isOpen = false, onClose }: SidebarProps) {
    const { url } = usePage();
    const menuGroups = normalizeGroups(groups, items);

    const isActive = (href: string) => {
        if (url === href) {
            return true;
        }
        if (href !== '/' && url.startsWith(href + '/')) {
            return true;
        }
        return false;
    };

    const groupHasActive = (group: SidebarMenuGroup) => group.items.some((item) => isActive(item.href));

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isOpen]);

    return (
        <>
            {isOpen && <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={onClose} aria-hidden />}

            <div
                className={`
                fixed lg:static inset-y-0 left-0 z-40
                w-64 bg-white border-r border-gray-200 shadow-custom
                transform transition-transform duration-300 ease-in-out
                ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
            `}
            >
                <div className="lg:hidden flex justify-between items-center p-4 border-b border-gray-200">
                    <span className="font-semibold text-primary">Menu</span>
                    <button type="button" onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg" aria-label="Tutup menu">
                        <FaTimes className="text-gray-600" />
                    </button>
                </div>

                <nav className="py-3 overflow-y-auto h-[calc(100vh-80px)] lg:max-h-[calc(100vh-80px)]" aria-label="Navigasi utama">
                    {menuGroups.map((group) => (
                        <div key={group.label} className="mb-1">
                            <p
                                className={`px-4 md:px-5 pt-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider ${
                                    groupHasActive(group) ? 'text-primary' : 'text-gray-400'
                                }`}
                            >
                                {group.label}
                            </p>
                            <ul className="list-none m-0 p-0">
                                {group.items.map((item) => {
                                    const Icon = iconMap[item.icon] ?? FaTachometerAlt;
                                    const active = isActive(item.href);

                                    return (
                                        <li key={item.href}>
                                            <Link
                                                href={item.href}
                                                onClick={() => onClose?.()}
                                                className={`flex items-center px-4 py-2.5 md:px-5 md:py-3 border-l-4 transition-all ${
                                                    active
                                                        ? 'bg-blue-50 border-primary text-primary font-semibold'
                                                        : 'border-transparent text-gray-700 hover:bg-blue-50/50 hover:text-primary'
                                                }`}
                                            >
                                                <Icon className="w-4 h-4 mr-3 flex-shrink-0 opacity-90" />
                                                <span className="text-sm leading-snug">{item.text}</span>
                                                {!!item.badge && item.badge > 0 && (
                                                    <span
                                                        className="ml-auto min-w-[1.5rem] px-1.5 py-0.5 rounded-full bg-warning text-white text-xs font-bold text-center"
                                                        aria-label={`${item.badge} menunggu`}
                                                    >
                                                        {item.badge > 99 ? '99+' : item.badge}
                                                    </span>
                                                )}
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    ))}
                </nav>
            </div>
        </>
    );
}
