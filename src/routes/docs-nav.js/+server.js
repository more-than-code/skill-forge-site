// The docs pages' one script: marks the section being read in the side navigation (Product Kit's DocsNav).
import { docsNavScript } from '@more-than-code/product-kit-site/docs-nav';

export const prerender = true;
export const GET = () => docsNavScript();
