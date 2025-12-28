import { useEffect } from 'react';
import { FaExclamationTriangle, FaTimes, FaCheckCircle, FaInfoCircle, FaTrash, FaBan } from 'react-icons/fa';

interface ConfirmDialogProps {
    show: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void;
    onCancel: () => void;
    type?: 'danger' | 'warning' | 'info' | 'success';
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
            icon: FaTrash,
            iconBg: 'bg-gradient-to-br from-red-100 to-red-50',
            iconColor: 'text-red-600',
            confirmBg: 'bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700',
            borderColor: 'border-red-200',
            titleColor: 'text-red-900',
        },
        warning: {
            icon: FaExclamationTriangle,
            iconBg: 'bg-gradient-to-br from-orange-100 to-orange-50',
            iconColor: 'text-orange-600',
            confirmBg: 'bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700',
            borderColor: 'border-orange-200',
            titleColor: 'text-orange-900',
        },
        info: {
            icon: FaInfoCircle,
            iconBg: 'bg-gradient-to-br from-blue-100 to-blue-50',
            iconColor: 'text-blue-600',
            confirmBg: 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700',
            borderColor: 'border-blue-200',
            titleColor: 'text-blue-900',
        },
        success: {
            icon: FaCheckCircle,
            iconBg: 'bg-gradient-to-br from-green-100 to-green-50',
            iconColor: 'text-green-600',
            confirmBg: 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700',
            borderColor: 'border-green-200',
            titleColor: 'text-green-900',
        },
    };

    const config = typeConfig[type];
    const Icon = config.icon;

    return (
        <div
            className={`fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[250] transition-all duration-300 p-4 ${
                show ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
            onClick={onCancel}
        >
            <div
                className={`bg-white rounded-2xl shadow-2xl w-full max-w-md transform transition-all duration-300 border-2 ${config.borderColor} ${
                    show ? 'scale-100 translate-y-0 opacity-100' : 'scale-95 translate-y-4 opacity-0'
                }`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header with Icon */}
                <div className="relative p-6 pb-4">
                    <div className="flex items-start gap-4">
                        <div className={`${config.iconBg} p-4 rounded-2xl shadow-lg animate-pulse-once`}>
                            <Icon className={`text-3xl ${config.iconColor}`} />
                        </div>
                        <div className="flex-1 pt-1">
                            <h3 className={`text-2xl font-bold ${config.titleColor} mb-2`}>{title}</h3>
                            <p className="text-gray-600 leading-relaxed whitespace-pre-line">{message}</p>
                        </div>
                    </div>
                    <button
                        onClick={onCancel}
                        className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors p-2 hover:bg-gray-100 rounded-lg"
                    >
                        <FaTimes className="text-xl" />
                    </button>
                </div>

                {/* Divider */}
                <div className="border-t border-gray-200 mx-6"></div>

                {/* Footer with Actions */}
                <div className="flex gap-3 p-6">
                    <button
                        onClick={onCancel}
                        className="flex-1 px-6 py-3 bg-white border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 hover:border-gray-400 transition-all hover:scale-105 active:scale-95 shadow-sm hover:shadow-md"
                    >
                        {cancelText}
                    </button>
                    <button
                        onClick={onConfirm}
                        className={`flex-1 px-6 py-3 ${config.confirmBg} text-white rounded-xl font-semibold transition-all hover:scale-105 active:scale-95 shadow-lg hover:shadow-xl flex items-center justify-center gap-2`}
                    >
                        {type === 'danger' && <FaTrash className="text-sm" />}
                        {type === 'warning' && <FaExclamationTriangle className="text-sm" />}
                        {type === 'info' && <FaInfoCircle className="text-sm" />}
                        {type === 'success' && <FaCheckCircle className="text-sm" />}
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}
