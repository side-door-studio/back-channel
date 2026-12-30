// Public settings only. This file is served to every visitor.
// Cloud sync stays off (and its code is never downloaded) while these are empty.
// Use the PUBLISHABLE key (sb_publishable_...). Never put a secret or service_role key here.
export const SYNC = { url: '', publishableKey: '' };

// Address of the project's files on GitHub, ending in a slash. News is read from there, so an update needs no new release of the site.
// While this is empty, or if GitHub cannot be reached, the site uses the data files it shipped with.
export const NEWS_URL = 'https://raw.githubusercontent.com/side-door-studio/back-channel/main/';

const CDN = 'https://cdn.jsdelivr.net/npm/three-globe@2.45.7/example/img/';
export const TEXTURES = { day: CDN + 'earth-blue-marble.jpg', night: CDN + 'earth-night.jpg', topo: CDN + 'earth-topology.png', water: CDN + 'earth-water.png' };
