import { RuleTester } from 'oxlint/plugins-dev';
import rule from './no-restricted-syntax.js';

const tester = new RuleTester({
	languageOptions: {
		ecmaVersion: 'latest',
		sourceType: 'module',
		parserOptions: { lang: 'ts' },
	},
});

const projectOptions = [
	{
		selector: 'FunctionExpression',
		message: 'Use arrow functions instead.',
	},
	{
		selector: 'TSIndexedAccessType > TSTypeOperator[operator="keyof"]',
		message: 'No keyof index access.',
	},
	{
		selector: 'TSAsExpression > TSAsExpression > TSUnknownKeyword',
		message: 'No double cast.',
	},
	{
		selector: 'RestElement > Identifier[name!="rest"]',
		message: 'Name it rest.',
	},
	{
		selector:
			'CallExpression[callee.object.name="console"][callee.property.name="error"]',
		message: 'Use log.error.',
	},
];

tester.run('no-restricted-syntax', rule, {
	valid: [
		{ code: 'const f = () => 1', options: projectOptions },
		{ code: 'type V = T[K]', options: projectOptions },
		{ code: 'const x = y as unknown', options: projectOptions },
		{
			code: 'const f = (...rest: Array<number>) => rest',
			options: projectOptions,
		},
		{ code: 'console.log(1)', options: projectOptions },
		// No options means nothing is restricted
		{ code: 'const f = function () {}' },
	],
	invalid: [
		{
			code: 'const f = function () {}',
			options: projectOptions,
			errors: [{ message: 'Use arrow functions instead.' }],
		},
		{
			code: 'type V = T[keyof T]',
			options: projectOptions,
			errors: [{ message: 'No keyof index access.' }],
		},
		{
			code: 'const x = y as unknown as string',
			options: projectOptions,
			errors: [{ message: 'No double cast.' }],
		},
		{
			code: 'const f = (...args: Array<number>) => args',
			options: projectOptions,
			errors: [{ message: 'Name it rest.' }],
		},
		{
			code: 'console.error(1)',
			options: projectOptions,
			errors: [{ message: 'Use log.error.' }],
		},
		// A selector without a message gets the default text
		{
			code: 'debugger',
			options: [{ selector: 'DebuggerStatement' }],
			errors: [
				{ message: "Using 'DebuggerStatement' is not allowed." },
			],
		},
		// Two entries with the same selector both report
		{
			code: 'debugger',
			options: [
				{ selector: 'DebuggerStatement', message: 'First.' },
				{ selector: 'DebuggerStatement', message: 'Second.' },
			],
			errors: [{ message: 'First.' }, { message: 'Second.' }],
		},
	],
});
