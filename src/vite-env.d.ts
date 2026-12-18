/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

declare module '*.md' {
	import type { MDXContent } from 'mdx/types';

	const content: MDXContent;
	export default content;
}

interface ImportMetaEnv {
	// The public URL of the site, used for canonical URLs and OG tags
	readonly VITE_SITE_URL: string;
}

interface ImportMeta {
	readonly env: ImportMetaEnv;
}
