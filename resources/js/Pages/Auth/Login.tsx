import { FormEvent, useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import AuthLayout from '@/Layouts/AuthLayout';
import { FaCalendarCheck, FaExclamationCircle } from 'react-icons/fa';

export default function Login() {
    const { errors } = usePage<any>().props;
    const [formData, setFormData] = useState({
        email: '',
        password: '',
    });
    const [loading, setLoading] = useState(false);

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        
        if (!formData.email || !formData.password) {
            return;
        }
        
        setLoading(true);
        
        router.post('/login', {
            email: formData.email.trim(),
            password: formData.password,
        }, {
            onFinish: () => setLoading(false),
            onError: (errors) => {
                console.log('Login errors:', errors);
            },
            onSuccess: () => {
                // Will redirect automatically
            },
        });
    };

    return (
        <AuthLayout>
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-10 animate-scale-in hover-lift">
                    <div className="text-center mb-8">
                        <div className="flex items-center justify-center text-primary text-4xl font-bold mb-2">
                            <FaCalendarCheck className="mr-3 animate-bounce-gentle" />
                            <span>RFG Group</span>
                        </div>
                    </div>

                <form onSubmit={handleSubmit}>
                    {/* Error Message */}
                    {errors?.email && (
                        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 animate-fade-in">
                            <FaExclamationCircle className="text-red-600 flex-shrink-0" />
                            <p className="text-red-800 text-sm">{errors.email}</p>
                        </div>
                    )}

                    <div className="mb-4">
                        <label htmlFor="email" className="block font-semibold text-gray-700 mb-2">
                            Email / Personal Number
                        </label>
                        <input
                            type="text"
                            id="email"
                            value={formData.email}
                            onChange={(e) => {
                                const value = e.target.value;
                                // Limit to 8 digits if it's numeric (personal number)
                                if (/^\d+$/.test(value) && value.length > 8) {
                                    return;
                                }
                                setFormData({ ...formData, email: value });
                            }}
                            className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all ${
                                errors?.email ? 'border-red-500' : 'border-gray-300'
                            }`}
                            placeholder="Email atau Personal Number (max 8 digit)"
                            required
                            autoComplete="username"
                            maxLength={50}
                        />
                        {errors?.email && (
                            <p className="text-red-500 text-sm mt-1">{errors.email}</p>
                        )}
                    </div>

                    <div className="mb-6">
                        <label htmlFor="password" className="block font-semibold text-gray-700 mb-2">
                            Password
                        </label>
                        <input
                            type="password"
                            id="password"
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all ${
                                errors?.password ? 'border-red-500' : 'border-gray-300'
                            }`}
                            placeholder="Password"
                            required
                            autoComplete="current-password"
                        />
                        {errors?.password && (
                            <p className="text-red-500 text-sm mt-1">{errors.password}</p>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-primary-dark transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 shadow-lg hover:shadow-xl"
                    >
                        {loading ? (
                            <span className="flex items-center justify-center gap-2">
                                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                Memproses...
                            </span>
                        ) : (
                            'Masuk ke Sistem'
                        )}
                    </button>

                    <div className="text-center mt-4">
                        <small className="text-gray-500 block">
                            Login untuk mengakses sistem booking ruangan meeting
                        </small>
                    </div>
                </form>
            </div>
        </AuthLayout>
    );
}

