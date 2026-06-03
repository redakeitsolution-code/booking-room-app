import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import {
    FaBars,
    FaCalendarCheck,
    FaChevronDown,
    FaSignOutAlt,
    FaUser,
    FaUserShield,
} from 'react-icons/fa';
import { PageProps } from '@/types';

interface NavbarProps {
    role: 'admin' | 'user';
    onMenuToggle?: () => void;
}

function userInitials(name?: string): string {
    if (!name?.trim()) {
        return '?';
    }
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) {
        return parts[0].slice(0, 2).toUpperCase();
    }
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Navbar({ role, onMenuToggle }: NavbarProps) {
    const { auth, panelMode } = usePage<PageProps & { panelMode?: string }>().props;
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    const isAdminAccount = auth?.user?.role === 'admin';
    const currentPanel = panelMode || (role === 'admin' ? 'admin' : 'user');
    const isAdminPanel = currentPanel === 'admin';
    const homeHref = isAdminPanel ? '/admin/dashboard' : '/dashboard';
    const panelLabel = isAdminPanel ? 'Panel Admin' : 'Panel User';

    const handleLogout = () => {
        setUserMenuOpen(false);
        router.post('/logout');
    };

    const switchPanel = (target: 'admin' | 'user') => {
        setUserMenuOpen(false);
        if (target === 'admin') {
            router.post('/switch-to-admin', {}, { preserveScroll: true });
        } else {
            router.post('/switch-to-user', {}, { preserveScroll: true });
        }
    };

    useEffect(() => {
        const onPointerDown = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setUserMenuOpen(false);
            }
        };
        if (userMenuOpen) {
            document.addEventListener('mousedown', onPointerDown);
        }
        return () => document.removeEventListener('mousedown', onPointerDown);
    }, [userMenuOpen]);

    const accountMeta = auth?.user?.email || auth?.user?.personal_number || '';

    return (
        <header className="bg-white border-b border-gray-200 sticky top-0 z-[60]">
            <div className="w-full px-4 md:px-6 lg:px-8">
                <div className="flex h-14 md:h-16 items-center justify-between gap-3">
                    {/* Kiri: sidebar + brand */}
                    <div className="flex items-center gap-2 min-w-0">
                        <button
                            type="button"
                            onClick={onMenuToggle}
                            className="lg:hidden p-2 text-primary hover:bg-gray-100 rounded-lg shrink-0"
                            aria-label="Buka menu navigasi"
                        >
                            <FaBars className="text-lg" />
                        </button>

                        <Link href={homeHref} className="flex items-center gap-2.5 min-w-0 group">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary/15 transition-colors">
                                <FaCalendarCheck className="text-lg" />
                            </span>
                            <span className="min-w-0 hidden sm:block">
                                <span className="block font-bold text-primary text-base md:text-lg leading-tight truncate">
                                    RFG Group
                                </span>
                                <span className="block text-[11px] text-gray-500 font-medium truncate">
                                    Booking Room · {panelLabel}
                                </span>
                            </span>
                        </Link>
                    </div>

                    {/* Kanan: mode pill (desktop) + menu akun */}
                    <div className="flex items-center gap-2 shrink-0">
                        <span
                            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                                isAdminPanel ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-primary'
                            }`}
                        >
                            {isAdminPanel ? <FaUserShield className="text-[10px]" /> : <FaUser className="text-[10px]" />}
                            {panelLabel}
                        </span>

                        <div className="relative" ref={menuRef}>
                            <button
                                type="button"
                                onClick={() => setUserMenuOpen((o) => !o)}
                                className={`flex items-center gap-2 pl-1 pr-2 py-1 rounded-lg border transition-colors ${
                                    userMenuOpen
                                        ? 'border-primary/30 bg-blue-50'
                                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                                }`}
                                aria-expanded={userMenuOpen}
                                aria-haspopup="true"
                            >
                                <span
                                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white ${
                                        isAdminPanel ? 'bg-warning' : 'bg-primary'
                                    }`}
                                >
                                    {userInitials(auth?.user?.name)}
                                </span>
                                <span className="hidden sm:block text-left max-w-[120px] md:max-w-[160px]">
                                    <span className="block text-sm font-semibold text-gray-800 truncate">
                                        {auth?.user?.name || 'User'}
                                    </span>
                                    {accountMeta && (
                                        <span className="block text-[10px] text-gray-500 truncate">{accountMeta}</span>
                                    )}
                                </span>
                                <FaChevronDown
                                    className={`text-gray-400 text-xs shrink-0 transition-transform ${
                                        userMenuOpen ? 'rotate-180' : ''
                                    }`}
                                />
                            </button>

                            {userMenuOpen && (
                                <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-gray-200 z-50 py-2 overflow-hidden">
                                    <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/80">
                                        <p className="text-sm font-semibold text-gray-900 truncate">
                                            {auth?.user?.name || 'User'}
                                        </p>
                                        {accountMeta && (
                                            <p className="text-xs text-gray-500 truncate mt-0.5">{accountMeta}</p>
                                        )}
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mt-2">
                                            Akun
                                        </p>
                                    </div>

                                    {isAdminAccount && (
                                        <div className="py-2 border-b border-gray-100">
                                            <p className="px-4 pb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                                Tampilan
                                            </p>
                                            <button
                                                type="button"
                                                onClick={() => switchPanel('admin')}
                                                className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2.5 ${
                                                    isAdminPanel
                                                        ? 'bg-amber-50 text-amber-900 font-semibold'
                                                        : 'text-gray-700 hover:bg-gray-50'
                                                }`}
                                            >
                                                <FaUserShield className="shrink-0" />
                                                Panel Admin
                                                {isAdminPanel && (
                                                    <span className="ml-auto text-xs text-amber-700">Aktif</span>
                                                )}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => switchPanel('user')}
                                                className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2.5 ${
                                                    !isAdminPanel
                                                        ? 'bg-blue-50 text-primary font-semibold'
                                                        : 'text-gray-700 hover:bg-gray-50'
                                                }`}
                                            >
                                                <FaUser className="shrink-0" />
                                                Panel User
                                                {!isAdminPanel && (
                                                    <span className="ml-auto text-xs text-primary">Aktif</span>
                                                )}
                                            </button>
                                        </div>
                                    )}

                                    <div className="py-1">
                                        <button
                                            type="button"
                                            onClick={handleLogout}
                                            className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2.5 font-medium"
                                        >
                                            <FaSignOutAlt className="shrink-0" />
                                            Keluar
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
}
