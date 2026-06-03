import { ReactNode, useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';
import Navbar from '@/Components/Navbar';
import Sidebar from '@/Components/Sidebar';
import Toast from '@/Components/Toast';

interface AdminLayoutProps {
    children: ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const { flash, panelMode } = usePage<any>().props;
    const [showSuccessToast, setShowSuccessToast] = useState(!!flash?.success);
    const [showErrorToast, setShowErrorToast] = useState(!!flash?.error);

    useEffect(() => {
        setShowSuccessToast(!!flash?.success);
    }, [flash?.success]);

    useEffect(() => {
        setShowErrorToast(!!flash?.error);
    }, [flash?.error]);
    
    // Determine actual role based on panel mode
    const actualRole = panelMode === 'user' ? 'user' : 'admin';

    const menuItems = [
        { icon: 'tachometer-alt', text: 'Dashboard Admin', page: 'dashboard', href: '/admin/dashboard' },
        { icon: 'calendar-alt', text: 'Semua Booking', page: 'all-bookings', href: '/admin/bookings' },
        { icon: 'sticky-note', text: 'Permintaan Tambahan', page: 'remarks', href: '/admin/remarks' },
        { icon: 'door-open', text: 'Kelola Ruangan', page: 'rooms', href: '/admin/rooms' },
        { icon: 'users', text: 'Kelola User', page: 'users', href: '/admin/users' },
        { icon: 'clipboard-list', text: 'Kelola Events', page: 'admin-events', href: '/admin/events' },
        { icon: 'file-alt', text: 'Laporan', page: 'report', href: '/admin/report' },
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

