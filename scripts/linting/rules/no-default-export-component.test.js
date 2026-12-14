import { RuleTester } from 'oxlint/plugins-dev';
import rule from './no-default-export-component.js';

const tester = new RuleTester({
	languageOptions: {
		ecmaVersion: 'latest',
		sourceType: 'module',
	},
});

tester.run('no-default-export-component', rule, {
	valid: [
		// Named-exporting a component is fine
		{
			code: `export const Button = () => { return null; };`,
		},
		// Default-exporting a non-component (camelCase) identifier is fine
		{
			code: `const theme = {}; export default theme;`,
		},
		// Default-exporting a non-component function declaration is fine
		{
			code: `export default function createTheme() { return {}; }`,
		},
	],
	invalid: [
		// Default-exporting a PascalCase identifier (component reference)
		{
			code: `const ErrorDialog = () => { return null; }; export default ErrorDialog;`,
			errors: [
				{
					messageId: 'noDefaultExport',
					data: { name: 'ErrorDialog' },
				},
			],
		},
		// Default-exporting a named PascalCase function declaration
		{
			code: `export default function UploaderStatusPanel() { return null; }`,
			errors: [
				{
					messageId: 'noDefaultExport',
					data: { name: 'UploaderStatusPanel' },
				},
			],
		},
		// Default-exporting an anonymous arrow function
		{
			code: `export default () => { return null; };`,
			errors: [{ messageId: 'noAnonymousDefaultExport' }],
		},
		// Default-exporting an anonymous function declaration
		{
			code: `export default function () { return null; }`,
			errors: [{ messageId: 'noAnonymousDefaultExport' }],
		},
	],
});
