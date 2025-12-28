import { Link, router } from '@inertiajs/react';
import { FaCalendarCheck, FaBars, FaTimes } from 'react-icons/fa';
import { usePage } from '@inertiajs/react';
import { PageProps } from '@/types';
import { useState } from 'react';

interface NavbarProps {
    role: 'admin' | 'user';
    onMenuToggle?: () => void;
}

export default function Navbar({ role, onMenuToggle }: NavbarProps) {
    const { auth } = usePage<PageProps>().props;
    const [showMobileMenu, setShowMobileMenu] = useState(false);

    const handleLogout = () => {
        router.post('/logout');
    };

    return (
        <nav className="bg-white shadow-custom sticky top-0 z-50 py-3 md:py-4">
            <div className="w-full px-4 md:px-6 lg:px-8 xl:px-12">
                <div className="flex items-center justify-between">
                    {/* Left Side - Mobile Menu + Logo */}
                    <div className="flex items-center gap-2">
                        {/* Mobile Menu Button */}
                        <button
                            onClick={onMenuToggle}
                            className="lg:hidden p-2 text-primary hover:bg-gray-100 rounded-lg"
                        >
                            <FaBars className="text-xl" />
                        </button>

                        {/* Logo */}
                        <Link href="/" className="flex items-center text-primary font-bold text-lg md:text-2xl">
                            <FaCalendarCheck className="mr-2 text-xl md:text-2xl" />
                            <span className="hidden sm:inline">MeetingRoom Booking</span>
                            <span className="sm:hidden">MRB</span>
                        </Link>
                    </div>
                    
                    {/* Right Side - Desktop Menu or Mobile Menu Button */}
                    <div className="flex items-center">
                        {/* Desktop Menu */}
                        <div className="hidden md:flex items-center gap-3">
                            <span className="text-primary font-medium truncate max-w-[150px]">
                                {auth?.user?.name || 'User'}
                            </span>
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold text-white ${
                                role === 'admin' ? 'bg-warning' : 'bg-primary'
                            }`}>
                                {role === 'admin' ? 'ADMIN' : 'USER'}
                            </span>
                            <button 
                                onClick={handleLogout}
                                className="px-4 py-2 text-sm font-semibold text-primary border border-primary rounded-lg hover:bg-primary hover:text-white transition-colors"
                            >
                                Logout
                            </button>
                        </div>

                        {/* Mobile Menu Button (Right) */}
                        <button
                            onClick={() => setShowMobileMenu(!showMobileMenu)}
                            className="md:hidden p-2 text-primary hover:bg-gray-100 rounded-lg"
                        >
                            {showMobileMenu ? <FaTimes className="text-xl" /> : <FaBars className="text-xl" />}
                        </button>
                    </div>
                </div>

                {/* Mobile Dropdown Menu */}
                {showMobileMenu && (
                    <div className="md:hidden mt-4 pt-4 border-t border-gray-200 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-primary font-medium">
                                {auth?.user?.name || 'User'}
                            </span>
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold text-white ${
                                role === 'admin' ? 'bg-warning' : 'bg-primary'
                            }`}>
                                {role === 'admin' ? 'ADMIN' : 'USER'}
                            </span>
                        </div>
                        <button 
                            onClick={handleLogout}
                            className="w-full px-4 py-2 text-sm font-semibold text-primary border border-primary rounded-lg hover:bg-primary hover:text-white transition-colors"
                        >
                            Logout
                        </button>
                    </div>
                )}
            </div>
        </nav>
    );
}

