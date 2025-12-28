import { useEffect } from 'react';
import { FaExclamationTriangle, FaTimes } from 'react-icons/fa';

interface ConfirmDialogProps {
    show: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void;
    onCancel: () => void;
    type?: 'danger' | 'warning' | 'info';
}

export default function ConfirmDialog({
    show,
    title,
    message,
    confirmText = 'Ya, Lanjutkan',
    cancelText = 'Batal',
    onConfirm,
    onCancel,
    type = 'danger',
}: ConfirmDialogProps) {
    useEffect(() => {
        if (show) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }

        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [show]);

    if (!show) return null;

    const typeConfig = {
        danger: {
            icon: FaExclamationTriangle,
            iconBg: 'bg-red-100',
            iconColor: 'text-danger',
            confirmBg: 'bg-danger hover:bg-red-600',
        },
        warning: {
            icon: FaExclamationTriangle,
            iconBg: 'bg-orange-100',
            iconColor: 'text-warning',
            confirmBg: 'bg-warning hover:bg-orange-600',
        },
        info: {
            icon: FaExclamationTriangle,
            iconBg: 'bg-blue-100',
            iconColor: 'text-primary',
            confirmBg: 'bg-primary hover:bg-primary-dark',
        },
    };

    const config = typeConfig[type];
    const Icon = config.icon;

    return (
        <div
            className={`fixed inset-0 bg-black/60 flex items-center justify-center z-[250] transition-opacity duration-300 p-4 ${
                show ? 'opacity-100' : 'opacity-0'
            }`}
            onClick={onCancel}
        >
            <div
                className={`bg-white rounded-xl shadow-2xl w-full max-w-md transform transition-all duration-300 ${
                    show ? 'scale-100 translate-y-0' : 'scale-90 translate-y-4'
                }`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header with Icon */}
                <div className="flex items-start justify-between p-6 border-b border-gray-200">
                    <div className="flex items-center gap-4">
                        <div className={`${config.iconBg} p-3 rounded-full animate-bounce-gentle`}>
                            <Icon className={`text-2xl ${config.iconColor}`} />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-gray-900">{title}</h3>
                        </div>
                    </div>
                    <button
                        onClick={onCancel}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                        <FaTimes className="text-xl" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6">
                    <p className="text-gray-600 leading-relaxed">{message}</p>
                </div>

                {/* Footer with Actions */}
                <div className="flex gap-3 p-6 bg-gray-50 rounded-b-xl">
                    <button
                        onClick={onCancel}
                        className="flex-1 px-4 py-3 bg-white border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-all hover:scale-105 active:scale-95 shadow-sm"
                    >
                        {cancelText}
                    </button>
                    <button
                        onClick={onConfirm}
                        className={`flex-1 px-4 py-3 ${config.confirmBg} text-white rounded-lg font-semibold transition-all hover:scale-105 active:scale-95 shadow-md hover:shadow-lg`}
                    >
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}

