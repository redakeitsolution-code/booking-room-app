import { FormEvent, useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import AuthLayout from '@/Layouts/AuthLayout';
import { FaEnvelope, FaExclamationCircle, FaIdCard, FaLock } from 'react-icons/fa';

export default function Login() {
    const { errors } = usePage<{ errors?: Record<string, string> }>().props;
    const [formData, setFormData] = useState({
        email: '',
        password: '',
    });
    const [loading, setLoading] = useState(false);

    const loginError = errors?.email;
    const isPersonalNumber = /^\d+$/.test(formData.email.trim());

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!formData.email.trim() || !formData.password) {
            return;
        }

        setLoading(true);
        router.post(
            '/login',
            {
                email: formData.email.trim(),
                password: formData.password,
            },
            {
                onFinish: () => setLoading(false),
            }
        );
    };

    return (
        <AuthLayout>
            <div className="w-full max-w-md">
                <div className="bg-white rounded-xl shadow-custom border border-gray-100 p-6 sm:p-8 md:p-10">
                    <div className="mb-8">
                        <h1 className="text-2xl font-bold text-primary">Masuk</h1>
                        <p className="text-sm text-gray-600 mt-1">
                            Gunakan email atau personal number (maks. 8 digit) dan password Anda.
                        </p>
                    </div>

                    {loginError && (
                        <div
                            className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2.5"
                            role="alert"
                        >
                            <FaExclamationCircle className="text-red-600 flex-shrink-0 mt-0.5" />
                            <p className="text-red-800 text-sm leading-snug">{loginError}</p>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-1.5">
                                Email atau Personal Number
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                                    {isPersonalNumber ? (
                                        <FaIdCard className="text-sm" />
                                    ) : (
                                        <FaEnvelope className="text-sm" />
                                    )}
                                </span>
                                <input
                                    type="text"
                                    id="email"
                                    value={formData.email}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        if (/^\d+$/.test(value) && value.length > 8) {
                                            return;
                                        }
                                        setFormData({ ...formData, email: value });
                                    }}
                                    className={`w-full pl-10 pr-4 py-3 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors ${
                                        loginError ? 'border-red-400 bg-red-50/30' : 'border-gray-300'
                                    }`}
                                    placeholder="nama@perusahaan.com atau 12345678"
                                    required
                                    autoComplete="username"
                                    maxLength={50}
                                />
                            </div>
                            <p className="text-xs text-gray-500 mt-1.5">
                                Personal number hanya angka, maksimal 8 digit.
                            </p>
                        </div>

                        <div>
                            <label htmlFor="password" className="block text-sm font-semibold text-gray-700 mb-1.5">
                                Password
                            </label>
                            <div className="relative">
                                <FaLock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none" />
                                <input
                                    type="password"
                                    id="password"
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    className={`w-full pl-10 pr-4 py-3 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors ${
                                        errors?.password ? 'border-red-400 bg-red-50/30' : 'border-gray-300'
                                    }`}
                                    placeholder="Masukkan password"
                                    required
                                    autoComplete="current-password"
                                />
                            </div>
                            {errors?.password && (
                                <p className="text-red-600 text-xs mt-1.5">{errors.password}</p>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-primary text-white py-3 rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
                        >
                            {loading ? (
                                <span className="flex items-center justify-center gap-2">
                                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    Memproses...
                                </span>
                            ) : (
                                'Masuk ke sistem'
                            )}
                        </button>
                    </form>
                </div>

                <p className="text-center text-xs text-gray-500 mt-6 px-4">
                    Butuh bantuan akses? Hubungi administrator sistem Anda.
                </p>
            </div>
        </AuthLayout>
    );
}
