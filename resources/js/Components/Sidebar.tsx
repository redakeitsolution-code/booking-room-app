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
    FaClipboardList
} from 'react-icons/fa';
import { useEffect } from 'react';

interface MenuItem {
    icon: string;
    text: string;
    page: string;
    href: string;
}

interface SidebarProps {
    items: MenuItem[];
    isOpen?: boolean;
    onClose?: () => void;
}

const iconMap: Record<string, any> = {
    'tachometer-alt': FaTachometerAlt,
    'calendar-alt': FaCalendarAlt,
    'sticky-note': FaStickyNote,
    'door-open': FaDoorOpen,
    'calendar': FaCalendar,
    'users': FaUsers,
    'file-alt': FaFileAlt,
    'clipboard-list': FaClipboardList,
};

export default function Sidebar({ items, isOpen = false, onClose }: SidebarProps) {
    const { url } = usePage();

    const isActive = (href: string) => {
        return url === href || url.startsWith(href + '/');
    };

    // Close sidebar when clicking outside on mobile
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
            {/* Mobile Overlay */}
            {isOpen && (
                <div 
                    className="fixed inset-0 bg-black/50 z-30 lg:hidden"
                    onClick={onClose}
                />
            )}

            {/* Sidebar */}
            <div className={`
                fixed lg:static inset-y-0 left-0 z-40
                w-64 bg-white border-r border-gray-200 shadow-custom
                transform transition-transform duration-300 ease-in-out
                ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
            `}>
                {/* Mobile Close Button */}
                <div className="lg:hidden flex justify-between items-center p-4 border-b border-gray-200">
                    <span className="font-semibold text-primary">Menu</span>
                    <button 
                        onClick={onClose}
                        className="p-2 hover:bg-gray-100 rounded-lg"
                    >
                        <FaTimes className="text-gray-600" />
                    </button>
                </div>

                {/* Menu Items */}
                <div className="py-2 overflow-y-auto h-[calc(100vh-80px)] lg:h-auto">
                    {items.map((item, index) => {
                        const Icon = iconMap[item.icon];
                        const active = isActive(item.href);
                        
                        return (
                            <Link
                                key={index}
                                href={item.href}
                                onClick={() => onClose?.()}
                                className={`flex items-center px-4 py-3 md:px-6 md:py-4 border-l-4 transition-all cursor-pointer ${
                                    active
                                        ? 'bg-blue-50 border-primary text-primary font-semibold'
                                        : 'border-transparent hover:bg-blue-50/50'
                                }`}
                            >
                                <Icon className="w-5 h-5 mr-3 flex-shrink-0" />
                                <span className="text-sm md:text-base">{item.text}</span>
                            </Link>
                        );
                    })}
                </div>
            </div>
        </>
    );
}

