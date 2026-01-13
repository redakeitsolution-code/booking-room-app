import '../css/app.css';
import './bootstrap';
import { createRoot } from 'react-dom/client';
import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { initializeCsrfToken, updateCsrfToken } from './utils/csrfToken';

const appName = window.document.getElementsByTagName('title')[0]?.innerText || 'RFG Group';

createInertiaApp({
    title: (title) => title ? `${title} ${appName}` : appName,
    resolve: (name) =>
        resolvePageComponent(
            `./Pages/${name}.tsx`,
            import.meta.glob('./Pages/**/*.tsx')
        ),
    setup({ el, App, props }) {
        const root = createRoot(el);
        
        // Initialize CSRF token from props or meta tag
        const csrfToken = props.initialPage?.props?.csrfToken;
        if (csrfToken) {
            updateCsrfToken(csrfToken);
        } else {
            initializeCsrfToken();
        }
        
        root.render(<App {...props} />);
        
        // Listen for Inertia page updates to refresh CSRF token
        const handleInertiaUpdate = (event: any) => {
            const page = event.detail?.page || event.detail?.page?.props;
            const newCsrfToken = page?.props?.csrfToken || page?.csrfToken;
            if (newCsrfToken) {
                updateCsrfToken(newCsrfToken);
            }
        };
        
        document.addEventListener('inertia:success', handleInertiaUpdate);
        document.addEventListener('inertia:finish', handleInertiaUpdate);
        
        // Also update token on any axios response (for non-Inertia requests)
        if (window.axios) {
            window.axios.interceptors.response.use(
                (response) => {
                    // Check if response contains new CSRF token
                    const newToken = response.headers['x-csrf-token'] || response.data?.csrfToken;
                    if (newToken) {
                        updateCsrfToken(newToken);
                    }
                    return response;
                },
                (error) => {
                    // Handle 419 CSRF token mismatch
                    if (error.response?.status === 419) {
                        // Try to get new token from response
                        const newToken = error.response.headers['x-csrf-token'];
                        if (newToken) {
                            updateCsrfToken(newToken);
                        } else {
                            // Reload page to get new token
                            window.location.reload();
                        }
                    }
                    return Promise.reject(error);
                }
            );
        }
    },
    progress: {
        color: '#2c5aa0',
    },
});

