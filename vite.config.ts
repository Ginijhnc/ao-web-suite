import path from 'path';
import mdx from '@mdx-js/rollup';
import react from '@vitejs/plugin-react';
import rehypeMdxImportMedia from 'rehype-mdx-import-media';
import remarkGfm from 'remark-gfm';
import { defineConfig, normalizePath } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { deferCssPlugin } from './vite-plugin-defer-css.js';

export default defineConfig({
	plugins: [
		{
			enforce: 'pre',
			...mdx({
				remarkPlugins: [remarkGfm],
				rehypePlugins: [
					[rehypeMdxImportMedia, { preserveQuery: 'props' }],
				],
			}),
		},
		react({
			compiler: {
				target: '19',
				sources: [
					normalizePath(
						path.resolve(import.meta.dirname, 'src'),
					),
				],
				environment: {
					enableResetCacheOnSourceFileChanges: true,
				},
			},
		}),
		deferCssPlugin(),
		VitePWA({
			registerType: 'autoUpdate',
			manifest: {
				name: 'AOWeb Suite',
				short_name: 'AOWeb',
				description:
					'Administrador y editor de recursos para Argentum Online Web.',
				theme_color: '#0E0D0A',
				background_color: '#0E0D0A',
				display: 'standalone',
				scope: '/',
				start_url: '/',
				icons: [
					{
						src: '/favicon-32x32.png',
						sizes: '32x32',
						type: 'image/png',
					},
					{
						src: '/apple-touch-icon.png',
						sizes: '180x180',
						type: 'image/png',
					},
				],
			},
			workbox: {
				/* Precache every build chunk so lazy routes (@Pages/*)
				   resolve from cache offline instead of surfacing
				   PageErrorFallback for what is really just uncached. */
				globPatterns: [
					'**/*.{js,css,html,ico,png,svg,webp,woff2}',
				],
				/* game_assets exceeds Workbox's 2 MiB precache limit and
				   is handled by the runtimeCaching entry below instead. */
				globIgnores: ['**/game_assets/**'],
				/* SPA fallback: offline navigation resolves to the cached
				   shell, replacing vercel.json's rewrite at the server. */
				navigateFallback: '/index.html',
				runtimeCaching: [
					{
						/* StaleWhileRevalidate: serves the cached file
						   immediately, then refetches in the background,
						   since these filenames can change in place. */
						urlPattern: /\/game_assets\/.*/,
						handler: 'StaleWhileRevalidate',
						options: {
							cacheName: 'game-assets-cache',
							expiration: {
								maxEntries: 500,
								maxAgeSeconds: 60 * 60 * 24 * 30,
							},
						},
					},
				],
			},
		}),
	],
	resolve: {
		alias: {
			'@Components': path.resolve(
				import.meta.dirname,
				'./src/components',
			),
			'@Features': path.resolve(
				import.meta.dirname,
				'./src/features',
			),
			'@Pages': path.resolve(import.meta.dirname, './src/pages'),
			'@Utils': path.resolve(import.meta.dirname, './src/utils'),
			'@Hooks': path.resolve(import.meta.dirname, './src/hooks'),
			'@Helpers': path.resolve(import.meta.dirname, './src/helpers'),
			'@Types': path.resolve(import.meta.dirname, './src/types'),
			'@SharedStyles': path.resolve(
				import.meta.dirname,
				'./src/styles',
			),
			'@Constants': path.resolve(
				import.meta.dirname,
				'./src/constants',
			),
			'@Theme': path.resolve(import.meta.dirname, './src/theme'),
			'@Assets': path.resolve(import.meta.dirname, './src/assets'),
			'@Contexts': path.resolve(
				import.meta.dirname,
				'./src/contexts',
			),
			'@Stores': path.resolve(import.meta.dirname, './src/stores'),
			'@Validators': path.resolve(
				import.meta.dirname,
				'./src/validators',
			),
			'@Fixtures': path.resolve(import.meta.dirname, './fixtures'),
		},
	},
	build: {
		target: 'esnext',
		sourcemap: false,
	},
	server: {
		port: 5173,
		open: true,
	},
});
