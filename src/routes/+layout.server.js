import { CONSOLE_LIVE } from '$lib/flags.js';
import { SITE_UPDATED } from '$lib/build.server.js';

export function load() {
	return { consoleLive: CONSOLE_LIVE, siteUpdated: SITE_UPDATED };
}
