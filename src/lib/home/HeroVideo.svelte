<script lang="ts">
	const label =
		'Silent 22-second animation. A team keeps adding skills and nobody knows which ones help. The same real task goes to two set-ups, without and with a skill. Both pass; the one with the skill costs less, so the team keeps it.';
</script>

<!-- The hero's silent loop: controls so anyone can pause it, a dark copy for the dark theme, and a still picture
     instead for people who ask for less motion. -->
<figure class="figure">
	<video autoplay muted loop playsinline controls width="1080" height="1080" aria-label={label}>
		<source src="/video/worth-it-dark.mp4" type="video/mp4" media="(prefers-color-scheme: dark)" />
		<source src="/video/worth-it.mp4" type="video/mp4" />
	</video>
	<picture>
		<source srcset="/video/worth-it-dark.jpg" media="(prefers-color-scheme: dark)" />
		<img src="/video/worth-it.jpg" width="1080" height="1080" loading="lazy" alt={label} />
	</picture>
	<figcaption>The same real task, without and with a skill. Illustrative numbers.</figcaption>
</figure>

<style>
	.figure {
		width: 100%;
		max-width: 520px;
		margin: 0 auto;
		padding: var(--space-2);
	}

	video,
	img {
		display: block;
		width: 100%;
		height: auto;
		border-radius: var(--r-md);
	}

	picture {
		display: none;
	}

	@media (prefers-reduced-motion: reduce) {
		video {
			display: none;
		}

		picture {
			display: block;
		}
	}
</style>
