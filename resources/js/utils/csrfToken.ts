/**
 * Utility functions for CSRF token management
 */

/**
 * Get CSRF token from meta tag
 */
export function getCsrfToken(): string | null {
    const metaTag = document.querySelector('meta[name="csrf-token"]');
    return metaTag?.getAttribute('content') || null;
}

/**
 * Update CSRF token in meta tag and axios headers
 */
export function updateCsrfToken(token: string): void {
    // Update meta tag
    const metaTag = document.querySelector('meta[name="csrf-token"]');
    if (metaTag) {
        metaTag.setAttribute('content', token);
    }
    
    // Update axios default header
    if (window.axios) {
        window.axios.defaults.headers.common['X-CSRF-TOKEN'] = token;
    }
}

/**
 * Initialize CSRF token from page props or meta tag
 */
export function initializeCsrfToken(csrfToken?: string): void {
    const token = csrfToken || getCsrfToken();
    if (token) {
        updateCsrfToken(token);
    } else {
        console.warn('CSRF token not found. Some requests may fail.');
    }
}








