import { ReactNode, useEffect } from 'react';
import { FaTimes } from 'react-icons/fa';

interface ModalProps {
    show: boolean;
    onClose: () => void;
    title?: string;
    children: ReactNode;
    maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
}

export default function Modal({ show, onClose, title, children, maxWidth = 'lg' }: ModalProps) {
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

    const maxWidthClasses = {
        sm: 'max-w-sm',
        md: 'max-w-md',
        lg: 'max-w-2xl',
        xl: 'max-w-4xl',
        '2xl': 'max-w-6xl',
    };

    return (
        <div 
            className={`fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-[200] transition-all duration-300 p-0 sm:p-4 ${
                show ? 'opacity-100 backdrop-blur-sm' : 'opacity-0'
            }`}
            onClick={onClose}
        >
            <div 
                className={`bg-white rounded-t-2xl sm:rounded-xl shadow-2xl w-full sm:w-11/12 ${maxWidthClasses[maxWidth]} max-h-[90vh] overflow-y-auto transform transition-all duration-300 ${
                    show ? 'translate-y-0 scale-100' : 'translate-y-full sm:translate-y-5 scale-95'
                }`}
                onClick={(e) => e.stopPropagation()}
            >
                {title && (
                    <div className="flex items-center justify-between p-4 md:p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
                        <h3 className="text-lg md:text-xl font-bold text-primary">{title}</h3>
                        <button
                            onClick={onClose}
                            className="text-gray-500 hover:text-gray-700 text-xl md:text-2xl p-1"
                        >
                            <FaTimes />
                        </button>
                    </div>
                )}
                <div className="p-4 md:p-6">
                    {children}
                </div>
            </div>
        </div>
    );
}

