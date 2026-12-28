<script lang="ts">
	// One page's head tags: Product Kit's SiteHead with what every page shares. URLs use SITE_URL on every host,
	// so pages.dev previews never become canonical. One link-preview image, static/og.png (1200x630, from
	// design/og-image.svg).
	import { SiteHead } from '@more-than-code/product-kit-site';
	import { OG_IMAGE_ALT, SITE_NAME, SITE_URL } from './links';

	let { title, description, path }: { title: string; description: string; path: string } = $props();
</script>

<SiteHead site={{ origin: SITE_URL, name: SITE_NAME, image: '/og.png', imageAlt: OG_IMAGE_ALT }} {title} {description} {path} />
