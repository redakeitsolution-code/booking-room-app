import { useEffect, useState } from 'react';
import { FaCheckCircle, FaExclamationCircle, FaInfoCircle, FaTimes } from 'react-icons/fa';

interface ToastProps {
    message: string;
    type?: 'success' | 'error' | 'info' | 'warning';
    duration?: number;
    onClose: () => void;
}

export default function Toast({ message, type = 'success', duration = 5000, onClose }: ToastProps) {
    const [isVisible, setIsVisible] = useState(false);
    const [isLeaving, setIsLeaving] = useState(false);

    useEffect(() => {
        // Trigger animation
        setTimeout(() => setIsVisible(true), 10);

        // Auto close
        const timer = setTimeout(() => {
            handleClose();
        }, duration);

        return () => clearTimeout(timer);
    }, [duration]);

    const handleClose = () => {
        setIsLeaving(true);
        setTimeout(() => {
            setIsVisible(false);
            onClose();
        }, 300);
    };

    const config = {
        success: {
            icon: FaCheckCircle,
            bgColor: 'bg-gradient-to-r from-green-500 to-green-600',
            iconColor: 'text-white',
            borderColor: 'border-green-400',
        },
        error: {
            icon: FaExclamationCircle,
            bgColor: 'bg-gradient-to-r from-red-500 to-red-600',
            iconColor: 'text-white',
            borderColor: 'border-red-400',
        },
        warning: {
            icon: FaExclamationCircle,
            bgColor: 'bg-gradient-to-r from-orange-500 to-orange-600',
            iconColor: 'text-white',
            borderColor: 'border-orange-400',
        },
        info: {
            icon: FaInfoCircle,
            bgColor: 'bg-gradient-to-r from-blue-500 to-blue-600',
            iconColor: 'text-white',
            borderColor: 'border-blue-400',
        },
    };

    const { icon: Icon, bgColor, iconColor, borderColor } = config[type];

    return (
        <div
            className={`fixed top-4 right-4 z-[300] transition-all duration-300 transform ${
                isVisible && !isLeaving
                    ? 'translate-x-0 opacity-100'
                    : 'translate-x-full opacity-0'
            }`}
        >
            <div
                className={`${bgColor} ${borderColor} border-l-4 shadow-2xl rounded-lg px-6 py-4 flex items-center gap-4 min-w-[320px] max-w-md backdrop-blur-sm`}
            >
                <div className={`${iconColor} animate-bounce-gentle`}>
                    <Icon className="text-2xl" />
                </div>
                
                <p className="text-white font-medium flex-1 pr-2 whitespace-pre-line">
                    {message}
                </p>
                
                <button
                    onClick={handleClose}
                    className="text-white hover:text-gray-200 transition-colors"
                >
                    <FaTimes className="text-lg" />
                </button>
            </div>

            {/* Progress bar */}
            <div className="absolute bottom-0 left-0 h-1 bg-white/30 w-full rounded-b-lg overflow-hidden">
                <div
                    className="h-full bg-white/60 animate-progress"
                    style={{
                        animationDuration: `${duration}ms`,
                    }}
                />
            </div>
        </div>
    );
}

