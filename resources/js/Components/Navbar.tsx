import { Link, router } from '@inertiajs/react';
import { FaCalendarCheck, FaBars, FaTimes, FaUserShield, FaUser } from 'react-icons/fa';
import { usePage } from '@inertiajs/react';
import { PageProps } from '@/types';
import { useState } from 'react';

interface NavbarProps {
    role: 'admin' | 'user';
    onMenuToggle?: () => void;
}

export default function Navbar({ role, onMenuToggle }: NavbarProps) {
    const { auth, panelMode } = usePage<PageProps & { panelMode?: string }>().props;
    const [showMobileMenu, setShowMobileMenu] = useState(false);
    const [showPanelSwitch, setShowPanelSwitch] = useState(false);

    const handleLogout = () => {
        router.post('/logout');
    };

    const handleSwitchToAdmin = () => {
        router.post('/switch-to-admin', {}, {
            preserveScroll: true,
        });
        setShowPanelSwitch(false);
    };

    const handleSwitchToUser = () => {
        router.post('/switch-to-user', {}, {
            preserveScroll: true,
        });
        setShowPanelSwitch(false);
    };

    const isAdmin = auth?.user?.role === 'admin';
    const currentPanelMode = panelMode || (role === 'admin' ? 'admin' : 'user');

    return (
        <nav className="bg-white shadow-custom sticky top-0 z-[60] py-3 md:py-4">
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
                            <span>RFG Group</span>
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
                            
                            {/* Panel Switch (Only for Admin) */}
                            {isAdmin && (
                                <div className="relative">
                                    <button
                                        onClick={() => setShowPanelSwitch(!showPanelSwitch)}
                                        className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors flex items-center gap-2 ${
                                            currentPanelMode === 'admin'
                                                ? 'bg-warning text-white hover:bg-orange-600'
                                                : 'bg-primary text-white hover:bg-primary-dark'
                                        }`}
                                    >
                                        {currentPanelMode === 'admin' ? (
                                            <>
                                                <FaUserShield />
                                                <span>Panel Admin</span>
                                            </>
                                        ) : (
                                            <>
                                                <FaUser />
                                                <span>Panel User</span>
                                            </>
                                        )}
                                    </button>
                                    
                                    {/* Dropdown Menu */}
                                    {showPanelSwitch && (
                                        <>
                                            <div 
                                                className="fixed inset-0 z-10" 
                                                onClick={() => setShowPanelSwitch(false)}
                                            />
                                            <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-20 py-2">
                                                <button
                                                    onClick={handleSwitchToAdmin}
                                                    className={`w-full text-left px-4 py-2 text-sm flex items-center gap-2 transition-colors ${
                                                        currentPanelMode === 'admin'
                                                            ? 'bg-warning/10 text-warning font-semibold'
                                                            : 'text-gray-700 hover:bg-gray-100'
                                                    }`}
                                                >
                                                    <FaUserShield />
                                                    <span>Panel Admin</span>
                                                    {currentPanelMode === 'admin' && <span className="ml-auto">✓</span>}
                                                </button>
                                                <button
                                                    onClick={handleSwitchToUser}
                                                    className={`w-full text-left px-4 py-2 text-sm flex items-center gap-2 transition-colors ${
                                                        currentPanelMode === 'user'
                                                            ? 'bg-primary/10 text-primary font-semibold'
                                                            : 'text-gray-700 hover:bg-gray-100'
                                                    }`}
                                                >
                                                    <FaUser />
                                                    <span>Panel User</span>
                                                    {currentPanelMode === 'user' && <span className="ml-auto">✓</span>}
                                                </button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                            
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
                        
                        {/* Panel Switch (Only for Admin) - Mobile */}
                        {isAdmin && (
                            <div className="space-y-2">
                                <button
                                    onClick={handleSwitchToAdmin}
                                    className={`w-full px-4 py-2 text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 ${
                                        currentPanelMode === 'admin'
                                            ? 'bg-warning text-white'
                                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                    }`}
                                >
                                    <FaUserShield />
                                    <span>Panel Admin</span>
                                    {currentPanelMode === 'admin' && <span>✓</span>}
                                </button>
                                <button
                                    onClick={handleSwitchToUser}
                                    className={`w-full px-4 py-2 text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 ${
                                        currentPanelMode === 'user'
                                            ? 'bg-primary text-white'
                                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                    }`}
                                >
                                    <FaUser />
                                    <span>Panel User</span>
                                    {currentPanelMode === 'user' && <span>✓</span>}
                                </button>
                            </div>
                        )}
                        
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

