<script lang="ts">
	import { WayBack } from '@more-than-code/product-kit-site';
	import Head from '$lib/Head.svelte';
	import SkillList from '$lib/SkillList.svelte';

	let { data } = $props();
</script>

<Head
	title="{data.tag} skills · Skill Forge Cloud"
	description="Skills tagged {data.tag} in the Skill Forge public catalog."
	path="/tags/{data.tag}"
/>

<WayBack href="/skills" label="Skills" />
<h1>Tagged <span class="chip tag">{data.tag}</span></h1>
<p class="muted">{data.skills.length} {data.skills.length === 1 ? 'skill' : 'skills'}</p>

<SkillList skills={data.skills} showGroup />

<style>
	.tag {
		font-size: var(--fs-lg);
		vertical-align: middle;
	}
</style>
