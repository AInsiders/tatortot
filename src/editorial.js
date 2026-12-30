import '@fontsource-variable/space-grotesk/wght.css';
import '@fontsource-variable/inter/wght.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import './style.css';
import './editorial.css';
import { icon } from './icons.js';
import { initDisplayPreferences } from './preferences.js';

initDisplayPreferences();
document.querySelectorAll('[data-icon]').forEach((item) => { item.innerHTML = icon(item.dataset.icon); });
