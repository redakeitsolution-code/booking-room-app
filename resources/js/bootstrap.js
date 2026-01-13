import axios from 'axios';
window.axios = axios;

window.axios.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest';

// Set CSRF token for axios requests
function setCsrfToken() {
    const token = document.head.querySelector('meta[name="csrf-token"]');
    if (token) {
        window.axios.defaults.headers.common['X-CSRF-TOKEN'] = token.content;
    } else {
        console.warn('CSRF token not found in meta tag');
    }
}

// Set initial CSRF token
setCsrfToken();

// Update CSRF token when meta tag changes (for SPA)
const observer = new MutationObserver(() => {
    setCsrfToken();
});

// Observe meta tag changes
const metaTag = document.head.querySelector('meta[name="csrf-token"]');
if (metaTag) {
    observer.observe(metaTag, { attributes: true, attributeFilter: ['content'] });
}

// Also set on DOMContentLoaded as fallback
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setCsrfToken);
} else {
    setCsrfToken();
}
