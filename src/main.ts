import { createApp } from 'vue';
import App from '@/App.vue';

// Self-hosted type (the CSP only allows fonts from our own origin).
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/instrument-sans';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@/assets/main.css';

import router from '@/router';
import { createPinia } from 'pinia';
import { logger } from '@/utils/logger';
import '@/services/firebase';

// Example usage of the custom logger
logger.info('Application initializing...');
logger.debug('Debug mode is active.');

const app = createApp(App);
app.use(createPinia());
app.use(router);

app.mount('#app');
logger.info('Application successfully mounted.');
