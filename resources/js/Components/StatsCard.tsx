interface StatsCardProps {
    number: number | string;
    label: string;
    variant?: 'primary' | 'success' | 'warning' | 'danger';
}

export default function StatsCard({ number, label, variant = 'primary' }: StatsCardProps) {
    const borderColors = {
        primary: 'border-primary',
        success: 'border-secondary',
        warning: 'border-warning',
        danger: 'border-danger',
    };

    const numberColors = {
        primary: 'text-primary',
        success: 'text-secondary',
        warning: 'text-warning',
        danger: 'text-danger',
    };

    return (
        <div className={`bg-white rounded-lg md:rounded-xl shadow-custom p-3 md:p-5 border-t-4 ${borderColors[variant]} hover-lift animate-scale-in transition-smooth hover:border-t-8`}>
            <div className={`text-2xl md:text-4xl font-bold ${numberColors[variant]} mb-1 md:mb-2 transition-all`}>
                {number}
            </div>
            <div className="text-gray-600 text-xs md:text-sm mt-0.5 md:mt-1">
                {label}
            </div>
        </div>
    );
}

