import { Link } from '@inertiajs/react';
import { FaLock, FaHome, FaArrowLeft } from 'react-icons/fa';
import AuthLayout from '@/Layouts/AuthLayout';

export default function Forbidden() {
    return (
        <AuthLayout>
            <div className="text-center">
                <div className="bg-white rounded-xl shadow-2xl p-12 max-w-md w-full animate-scale-in">
                    <div className="mb-6">
                        <div className="inline-flex items-center justify-center w-24 h-24 bg-red-100 rounded-full mb-4 animate-bounce-gentle">
                            <FaLock className="text-5xl text-danger" />
                        </div>
                        <h1 className="text-6xl font-bold text-gray-800 mb-2">403</h1>
                        <h2 className="text-2xl font-bold text-primary mb-4">Akses Ditolak</h2>
                        <p className="text-gray-600 mb-6">
                            Maaf, Anda tidak memiliki izin untuk mengakses halaman ini. 
                            Hanya administrator yang dapat mengakses modul admin.
                        </p>
                    </div>

                    <div className="space-y-3">
                        <Link
                            href="/dashboard"
                            className="flex items-center justify-center gap-2 w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-primary-dark transition-all hover:scale-105 active:scale-95 shadow-md hover:shadow-lg"
                        >
                            <FaHome />
                            Kembali ke Dashboard
                        </Link>
                        <Link
                            href="/login"
                            className="flex items-center justify-center gap-2 w-full bg-gray-200 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-300 transition-all hover:scale-105 active:scale-95"
                        >
                            <FaArrowLeft />
                            Kembali ke Login
                        </Link>
                    </div>
                </div>
            </div>
        </AuthLayout>
    );
}

