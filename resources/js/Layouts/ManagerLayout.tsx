import { ReactNode } from 'react';
import { usePage } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import UserLayout from '@/Layouts/UserLayout';

/**
 * Layout untuk halaman yang dipakai Admin dan Sub Admin (kelola voucher).
 * Sub Admin tetap di panel user, jadi tidak melihat menu admin yang tidak bisa dibukanya.
 */
export default function ManagerLayout({ children }: { children: ReactNode }) {
    const { auth } = usePage<any>().props;

    if (auth?.user?.role === 'admin') {
        return <AdminLayout>{children}</AdminLayout>;
    }

    return <UserLayout>{children}</UserLayout>;
}
