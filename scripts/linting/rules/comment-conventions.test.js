import { RuleTester } from 'oxlint/plugins-dev';
import rule from './comment-conventions.js';

const tester = new RuleTester({
	languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
});

const atLimit = 'a'.repeat(75);
const overLimit = 'a'.repeat(76);

tester.run('comment-conventions', rule, {
	valid: [
		// A single line comment on its own
		{ code: '// one line\nconst x = 1' },
		// Two line comments separated by a blank line are not a run
		{ code: '// first\n\n// second\nconst x = 1' },
		// Trailing comments on consecutive code lines are not a run
		{ code: 'const a = 1 // first\nconst b = 2 // second' },
		// A code line between two comments breaks the run
		{ code: '// first\nconst a = 1\n// second\nconst b = 2' },
		// eslint directive followed by a regular comment
		{
			code: '// eslint-disable-next-line no-console\n// note\nconsole.log(1)',
		},
		// oxlint directive followed by a regular comment
		{
			code: '// oxlint-disable-next-line no-console\n// note\nconsole.log(1)',
		},
		// Consecutive triple-slash references are directives
		{
			code: '/// <reference types="a" />\n/// <reference types="b" />',
		},
		// Multiline block comment is the expected style
		{ code: '/* first line\n   second line */\nconst x = 1' },
		// JSDoc body line exactly at the limit
		{ code: `/**\n * ${atLimit}\n */\nconst x = 1` },
		// Single-line JSDoc at the limit
		{ code: `/** ${atLimit} */\nconst x = 1` },
		// Long JSDoc line containing a URL is exempt
		{
			code: `/**\n * https://example.com/${overLimit}\n */\nconst x = 1`,
		},
		// Width limit only applies to JSDoc, not plain block comments
		{ code: `/* ${overLimit} */\nconst x = 1` },
	],
	invalid: [
		// JSDoc body line over the limit
		{
			code: `/**\n * ${overLimit}\n */\nconst x = 1`,
			errors: [{ messageId: 'jsdocTooWide', line: 2 }],
		},
		// Single-line JSDoc over the limit
		{
			code: `/** ${overLimit} */\nconst x = 1`,
			errors: [{ messageId: 'jsdocTooWide', line: 1 }],
		},
		// Every over-wide line in one JSDoc is reported
		{
			code: `/**\n * ${overLimit}\n * ok\n * ${overLimit}\n */\nconst x = 1`,
			errors: [
				{ messageId: 'jsdocTooWide', line: 2 },
				{ messageId: 'jsdocTooWide', line: 4 },
			],
		},
		// Two consecutive line comments become one block
		{
			code: '// first\n// second\nconst x = 1',
			output: '/* first\n   second */\nconst x = 1',
			errors: [{ messageId: 'lineCommentRun', line: 1 }],
		},
		// Indentation is preserved on continuation lines
		{
			code: 'const f = () => {\n\t// first\n\t// second\n\t// third\n\treturn 1\n}',
			output: 'const f = () => {\n\t/* first\n\t   second\n\t   third */\n\treturn 1\n}',
			errors: [{ messageId: 'lineCommentRun', line: 2 }],
		},
		// A run containing "*/" is reported without a fix
		{
			code: '// closes with */ here\n// second\nconst x = 1',
			output: null,
			errors: [{ messageId: 'lineCommentRun' }],
		},
		// Separate runs are reported separately
		{
			code: '// a\n// b\nconst x = 1\n// c\n// d\nconst y = 2',
			output: '/* a\n   b */\nconst x = 1\n/* c\n   d */\nconst y = 2',
			errors: [
				{ messageId: 'lineCommentRun', line: 1 },
				{ messageId: 'lineCommentRun', line: 4 },
			],
		},
	],
});
