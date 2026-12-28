import { siteUpdated } from '@more-than-code/product-kit-site/updated';
import { CONSOLE_LIVE } from '$lib/flags.js';
import { SITE_REPO_URL } from '$lib/links';

// The footer's Updated date: the last commit that changed what the Site publishes. Pages clones one commit,
// so the rest of the history comes from the public repository.
const SITE_UPDATED = siteUpdated(['src', 'static'], { repo: SITE_REPO_URL });

export function load() {
	return { consoleLive: CONSOLE_LIVE, siteUpdated: SITE_UPDATED };
}
