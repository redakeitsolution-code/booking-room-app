import { ReactNode, useState } from 'react';
import { usePage } from '@inertiajs/react';
import Navbar from '@/Components/Navbar';
import Sidebar from '@/Components/Sidebar';
import Toast from '@/Components/Toast';

interface UserLayoutProps {
    children: ReactNode;
}

export default function UserLayout({ children }: UserLayoutProps) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const { flash, panelMode } = usePage<any>().props;
    const [showSuccessToast, setShowSuccessToast] = useState(!!flash?.success);
    const [showErrorToast, setShowErrorToast] = useState(!!flash?.error);
    
    // Determine actual role based on panel mode
    const actualRole = panelMode === 'admin' ? 'admin' : 'user';

    const menuItems = [
        { icon: 'tachometer-alt', text: 'Dashboard', page: 'dashboard', href: '/dashboard' },
        { icon: 'calendar-alt', text: 'Booking Saya', page: 'my-bookings', href: '/my-bookings' },
        { icon: 'door-open', text: 'Daftar Ruangan', page: 'rooms', href: '/rooms' },
        { icon: 'clipboard-list', text: 'Events', page: 'events', href: '/events' },
        { icon: 'calendar', text: 'Kalender', page: 'calendar', href: '/calendar' },
        { icon: 'file-alt', text: 'Laporan', page: 'report', href: '/report' },
    ];

    return (
        <div className="min-h-screen bg-gray-50">
            <Navbar role={actualRole} onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />
            <div className="flex min-h-[calc(100vh-64px)] md:min-h-[calc(100vh-80px)]">
                <Sidebar items={menuItems} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
                <div className="flex-1 p-3 md:p-6 bg-light-bg overflow-y-auto w-full animate-fade-in">
                    {children}
                </div>
            </div>

            {/* Toast Notifications */}
            {showSuccessToast && flash?.success && (
                <Toast
                    message={flash.success}
                    type="success"
                    onClose={() => setShowSuccessToast(false)}
                />
            )}
            {showErrorToast && flash?.error && (
                <Toast
                    message={flash.error}
                    type="error"
                    onClose={() => setShowErrorToast(false)}
                />
            )}
        </div>
    );
}

