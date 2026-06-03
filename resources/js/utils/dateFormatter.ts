/**
 * Format date to Indonesian format
 * @param dateString - Date string in format YYYY-MM-DD or ISO format
 * @returns Formatted date string in Indonesian format (DD MMMM YYYY)
 */
/** Ambil YYYY-MM-DD dari string tanggal (hindari geser timezone di kalender). */
export function toCalendarYmd(dateString: string | null | undefined): string | null {
    if (!dateString) {
        return null;
    }
    const match = dateString.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return match ? match[0] : null;
}

/** Format Date lokal ke YYYY-MM-DD. */
export function dateToCalendarYmd(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function formatDateIndonesian(dateString: string | null | undefined): string {
    if (!dateString) return '-';
    
    try {
        // Handle ISO format (2026-01-12T00:00:00.000000Z)
        const date = new Date(dateString);
        
        // Check if date is valid
        if (isNaN(date.getTime())) {
            return dateString; // Return original if invalid
        }
        
        const day = date.getDate();
        const monthNames = [
            'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
            'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
        ];
        const month = monthNames[date.getMonth()];
        const year = date.getFullYear();
        
        return `${day} ${month} ${year}`;
    } catch (error) {
        // If parsing fails, try to extract date part from ISO string
        const dateMatch = dateString.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (dateMatch) {
            const [, year, month, day] = dateMatch;
            const monthNames = [
                'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
                'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
            ];
            return `${parseInt(day)} ${monthNames[parseInt(month) - 1]} ${year}`;
        }
        
        return dateString; // Return original if all parsing fails
    }
}

/**
 * Format date to Indonesian format with time
 * @param dateString - Date string
 * @param timeString - Time string in format HH:mm
 * @returns Formatted date string with time
 */
export function formatDateTimeIndonesian(dateString: string | null | undefined, timeString?: string | null): string {
    const dateFormatted = formatDateIndonesian(dateString);
    if (timeString) {
        return `${dateFormatted}, ${timeString}`;
    }
    return dateFormatted;
}









