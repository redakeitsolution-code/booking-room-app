import { ReactNode, useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';
import Navbar from '@/Components/Navbar';
import Sidebar, { SidebarMenuGroup } from '@/Components/Sidebar';
import Toast from '@/Components/Toast';

interface UserLayoutProps {
    children: ReactNode;
}

export default function UserLayout({ children }: UserLayoutProps) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const { flash, panelMode, auth, voucherPendingCount } = usePage<any>().props;
    const [showSuccessToast, setShowSuccessToast] = useState(!!flash?.success);
    const [showErrorToast, setShowErrorToast] = useState(!!flash?.error);

    useEffect(() => {
        setShowSuccessToast(!!flash?.success);
    }, [flash?.success]);

    useEffect(() => {
        setShowErrorToast(!!flash?.error);
    }, [flash?.error]);

    const actualRole = panelMode === 'admin' ? 'admin' : 'user';
    const eventsAccess = auth?.user?.events_access ?? 'participate';
    const canViewEvents = eventsAccess !== 'none';
    const canManageEvents = eventsAccess === 'manage';
    const canManageVouchers = !!auth?.user?.can_manage_vouchers;

    const menuGroups: SidebarMenuGroup[] = [
        {
            label: 'Utama',
            items: [{ icon: 'tachometer-alt', text: 'Dashboard', page: 'dashboard', href: '/dashboard' }],
        },
        {
            label: 'Booking Ruangan',
            items: [
                { icon: 'calendar-alt', text: 'Booking Saya', page: 'my-bookings', href: '/my-bookings' },
                { icon: 'door-open', text: 'Daftar Ruangan', page: 'rooms', href: '/rooms' },
                { icon: 'calendar', text: 'Kalender', page: 'calendar', href: '/calendar' },
            ],
        },
        ...(canViewEvents
            ? [
                  {
                      label: 'Events',
                      items: [
                          { icon: 'clipboard-list', text: 'Program Events', page: 'events', href: '/events' },
                          ...(canManageEvents
                              ? [
                                    {
                                        icon: 'users',
                                        text: 'Kelola Events',
                                        page: 'admin-events',
                                        href: '/admin/events',
                                    },
                                ]
                              : []),
                      ],
                  } as SidebarMenuGroup,
              ]
            : []),
        {
            label: 'Voucher',
            items: [
                { icon: 'ticket', text: 'Voucher Saya', page: 'vouchers', href: '/vouchers' },
                ...(canManageVouchers
                    ? [
                          {
                              icon: 'clipboard-list',
                              text: 'Kelola Request Voucher',
                              page: 'voucher-requests',
                              href: '/admin/voucher-requests',
                              badge: voucherPendingCount,
                          },
                      ]
                    : []),
            ],
        },
        {
            label: 'Laporan',
            items: [
                { icon: 'file-alt', text: 'Laporan Saya', page: 'report', href: '/report' },
                ...(canManageVouchers
                    ? [{ icon: 'chart-bar', text: 'Laporan Voucher', page: 'voucher-report', href: '/admin/voucher-report' }]
                    : []),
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
