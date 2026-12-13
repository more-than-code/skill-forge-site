<script lang="ts">
	// Title, description, canonical and Open Graph tags for one page. URLs use SITE_URL on every
	// host, so pages.dev previews never become canonical. Every page shares one link-preview image,
	// static/og.png (1200x630, from design/og-image.svg); X needs an absolute URL for it.
	import { OG_IMAGE_ALT, OG_IMAGE_URL, SITE_URL } from './links';

	let { title, description, path }: { title: string; description: string; path: string } = $props();
	const url = $derived(`${SITE_URL}${path === "/" ? "" : path}`);
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={url} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="Skill Forge Cloud" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={url} />
	<meta property="og:image" content={OG_IMAGE_URL} />
	<meta property="og:image:type" content="image/png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={OG_IMAGE_ALT} />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={OG_IMAGE_URL} />
	<meta name="twitter:image:alt" content={OG_IMAGE_ALT} />
</svelte:head>
