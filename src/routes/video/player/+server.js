// The page the home page's film plays in (Product Kit's PitchVideo opens it in a frame). Its headers are in
// static/_headers. Every line the voice speaks is also on screen, so it has no captions file.
import { playerPage } from '@more-than-code/product-kit-site/player';
import { VIDEO } from '$lib/links';

export const prerender = true;
export const GET = () => playerPage(VIDEO);
