import { ReactNode, useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';
import Navbar from '@/Components/Navbar';
import Sidebar, { SidebarMenuGroup } from '@/Components/Sidebar';
import Toast from '@/Components/Toast';

interface AdminLayoutProps {
    children: ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const { flash, panelMode, voucherPendingCount } = usePage<any>().props;
    const [showSuccessToast, setShowSuccessToast] = useState(!!flash?.success);
    const [showErrorToast, setShowErrorToast] = useState(!!flash?.error);

    useEffect(() => {
        setShowSuccessToast(!!flash?.success);
    }, [flash?.success]);

    useEffect(() => {
        setShowErrorToast(!!flash?.error);
    }, [flash?.error]);

    const actualRole = panelMode === 'user' ? 'user' : 'admin';

    const menuGroups: SidebarMenuGroup[] = [
        {
            label: 'Utama',
            items: [{ icon: 'tachometer-alt', text: 'Dashboard', page: 'dashboard', href: '/admin/dashboard' }],
        },
        {
            label: 'Booking Ruangan',
            items: [
                { icon: 'calendar-alt', text: 'Semua Booking', page: 'all-bookings', href: '/admin/bookings' },
                { icon: 'calendar', text: 'Kalender', page: 'calendar-admin', href: '/admin/calendar' },
                { icon: 'sticky-note', text: 'Permintaan Tambahan', page: 'remarks', href: '/admin/remarks' },
                { icon: 'door-open', text: 'Kelola Ruangan', page: 'rooms', href: '/admin/rooms' },
            ],
        },
        {
            label: 'Events',
            items: [
                { icon: 'clipboard-list', text: 'Kelola Events', page: 'admin-events', href: '/admin/events' },
            ],
        },
        {
            label: 'Voucher',
            items: [
                {
                    icon: 'ticket',
                    text: 'Request Voucher',
                    page: 'voucher-requests',
                    href: '/admin/voucher-requests',
                    badge: voucherPendingCount,
                },
                { icon: 'calendar-check', text: 'Periode & Kuota', page: 'voucher-periods', href: '/admin/voucher-periods' },
                { icon: 'bolt', text: 'Pecahan Elektrik', page: 'voucher-denominations', href: '/admin/voucher-denominations' },
            ],
        },
        {
            label: 'Administrasi',
            items: [
                { icon: 'users', text: 'Kelola User', page: 'users', href: '/admin/users' },
                { icon: 'building', text: 'Kelola Departemen', page: 'departments', href: '/admin/departments' },
            ],
        },
        {
            label: 'Laporan',
            items: [
                { icon: 'file-alt', text: 'Laporan Booking', page: 'report', href: '/admin/report' },
                { icon: 'chart-bar', text: 'Laporan Voucher', page: 'voucher-report', href: '/admin/voucher-report' },
            ],
        },
    ];

    return (
        <div className="min-h-screen bg-gray-50">
            <Navbar role={actualRole} onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />
            <div className="flex min-h-[calc(100vh-64px)] md:min-h-[calc(100vh-80px)]">
                <Sidebar groups={menuGroups} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
                <div className="flex-1 p-3 md:p-6 bg-light-bg overflow-y-auto w-full animate-fade-in">{children}</div>
            </div>

            {showSuccessToast && flash?.success && (
                <Toast message={flash.success} type="success" onClose={() => setShowSuccessToast(false)} />
            )}
            {showErrorToast && flash?.error && (
                <Toast message={flash.error} type="error" onClose={() => setShowErrorToast(false)} />
            )}
        </div>
    );
}
