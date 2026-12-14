import { RuleTester } from 'oxlint/plugins-dev';
import rule from './no-ai-isms.js';

const tester = new RuleTester({
	languageOptions: {
		ecmaVersion: 'latest',
		sourceType: 'module',
		parserOptions: { ecmaFeatures: { jsx: true } },
	},
});

tester.run('no-ai-isms', rule, {
	valid: [
		// Statement semicolons are code, not prose
		{ code: 'const a = 1;\nconst b = 2;' },
		// Plain comment with ordinary punctuation
		{ code: '// Reads the file, then parses it.\nconst x = 1;' },
		// Hyphens and hyphenated words are fine
		{ code: "const label = 'whitespace-only, zero-strip';" },
		// Decrement operator is code
		{ code: 'let i = 1;\ni--;' },
		// CSS custom properties inside a string
		{ code: "const color = 'var(--primary)';" },
		// CLI flags inside a string
		{ code: "const cmd = 'pnpm test --headed';" },
		// CSS tagged templates need semicolons
		{ code: 'const s = css`color: red; margin: 0;`;' },
		// keyframes tagged templates need semicolons
		{ code: 'const k = keyframes`from { opacity: 0; }`;' },
		// Inline code in a comment is skipped
		{ code: '/** Call `run();` once. */\nconst x = 1;' },
		// Directive comments are skipped, including "--" descriptions
		{
			code: '// eslint-disable-next-line no-undef -- legacy global\nfoo();',
		},
		// TypeScript directive comments are skipped
		{ code: '// @ts-expect-error -- reason; more\nconst x = 1;' },
		// HTML entities in JSX text are not semicolons
		{ code: 'const el = <p>Hola&nbsp;mundo</p>;' },
		// Directive prologue is skipped
		{ code: "'use strict';\nconst x = 1;" },
		// Commented-out call ending in a semicolon
		{
			code: "// console.log('[chunk error]', chunkError?.message);\nconst x = 1;",
		},
		// Commented-out top-level await
		{ code: '// await page.waitForTimeout(5000);\nconst x = 1;' },
		// Commented-out declaration inside a JSDoc line
		{ code: '/**\n * const a = run();\n */\nconst x = 1;' },
		// Commented-out code with a string containing "--"
		{ code: "// run('a -- b');\nconst x = 1;" },
		// Ellipsis is allowed
		{ code: "const s = 'Subiendo...';" },
	],
	invalid: [
		// Em dash in a line comment
		{
			code: '// fast — and safe\nconst x = 1;',
			errors: [
				{
					messageId: 'aiIsm',
					data: { found: '—' },
					line: 1,
					column: 8,
				},
			],
		},
		// Em dash in a string literal
		{
			code: "const s = 'Listo — ya está';",
			errors: [
				{
					messageId: 'aiIsm',
					data: { found: '—' },
					line: 1,
					column: 17,
				},
			],
		},
		// En dash in a JSDoc comment
		{
			code: '/**\n * Pages 1–5 only.\n */\nconst x = 1;',
			errors: [
				{ messageId: 'aiIsm', data: { found: '–' }, line: 2 },
			],
		},
		// Spaced double dash in a block comment
		{
			code: '/* fast -- and safe */\nconst x = 1;',
			errors: [
				{ messageId: 'aiIsm', data: { found: '--' }, line: 1 },
			],
		},
		// Unspaced double dash between words
		{
			code: "const s = 'fast--and safe';",
			errors: [
				{ messageId: 'aiIsm', data: { found: '--' }, line: 1 },
			],
		},
		// Semicolon in a comment
		{
			code: '// consumers read only; mutations go through actions\nconst x = 1;',
			errors: [
				{
					messageId: 'aiIsm',
					data: { found: ';' },
					line: 1,
					column: 22,
				},
			],
		},
		// Semicolon at the end of a comment line
		{
			code: '/**\n * Receives the files;\n * returns a result.\n */\nconst x = 1;',
			errors: [
				{ messageId: 'aiIsm', data: { found: ';' }, line: 2 },
			],
		},
		// Semicolon in a string literal
		{
			code: "const s = 'Archivo inválido; reintentá';",
			errors: [
				{ messageId: 'aiIsm', data: { found: ';' }, line: 1 },
			],
		},
		// Semicolon at the end of a string literal
		{
			code: "const s = 'Archivo inválido;';",
			errors: [
				{ messageId: 'aiIsm', data: { found: ';' }, line: 1 },
			],
		},
		// Semicolon in template text
		{
			code: 'const s = `Hola ${name}; chau`;',
			errors: [
				{
					messageId: 'aiIsm',
					data: { found: ';' },
					line: 1,
					column: 23,
				},
			],
		},
		// Semicolon in JSX text
		{
			code: 'const el = <p>Listo; seguí</p>;',
			errors: [
				{
					messageId: 'aiIsm',
					data: { found: ';' },
					line: 1,
					column: 19,
				},
			],
		},
		// A single word before a semicolon is still prose
		{
			code: '// Retry; then fail\nconst x = 1;',
			errors: [
				{ messageId: 'aiIsm', data: { found: ';' }, line: 1 },
			],
		},
		// Prose after a closing parenthesis is still flagged
		{
			code: '// Reads the file (once);\nconst x = 1;',
			errors: [
				{ messageId: 'aiIsm', data: { found: ';' }, line: 1 },
			],
		},
		// Prose line is flagged even when another line is code
		{
			code: '/* run();\n   then it stops; later it resumes */\nconst x = 1;',
			errors: [
				{
					messageId: 'aiIsm',
					data: { found: ';' },
					line: 2,
					column: 16,
				},
			],
		},
		// Several violations in one comment are reported separately
		{
			code: '// a — b; c -- d\nconst x = 1;',
			errors: [
				{ messageId: 'aiIsm', data: { found: '—' }, column: 5 },
				{ messageId: 'aiIsm', data: { found: ';' }, column: 8 },
				{ messageId: 'aiIsm', data: { found: '--' }, column: 11 },
			],
		},
	],
});
