interface LoadingSpinnerProps {
    size?: 'sm' | 'md' | 'lg';
    color?: string;
}

export default function LoadingSpinner({ size = 'md', color = 'border-primary' }: LoadingSpinnerProps) {
    const sizes = {
        sm: 'w-4 h-4 border-2',
        md: 'w-8 h-8 border-3',
        lg: 'w-12 h-12 border-4',
    };

    return (
        <div className="flex items-center justify-center">
            <div
                className={`${sizes[size]} ${color} border-t-transparent rounded-full animate-spin`}
            />
        </div>
    );
}

