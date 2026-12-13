import { RuleTester } from 'oxlint/plugins-dev';
import rule from './spaced-comment.js';

const tester = new RuleTester({
	languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
});

const projectOptions = ['always', { markers: ['/'] }];

tester.run('spaced-comment', rule, {
	valid: [
		{ code: '// comment', options: projectOptions },
		{ code: '/* block */', options: projectOptions },
		// JSDoc uses the implicit * marker
		{ code: '/** JSDoc */', options: projectOptions },
		{ code: '/**\n * JSDoc body\n */', options: projectOptions },
		// Triple-slash directives use the configured / marker
		{
			code: '/// <reference types="vite/client" />',
			options: projectOptions,
		},
		// Empty comments and marker-only comments are ignored
		{ code: '//', options: projectOptions },
		{ code: '///', options: projectOptions },
		// Tabs count as spacing
		{ code: '//\tcomment', options: projectOptions },
		// Exceptions are allowed when followed by a line end
		{ code: '//------', options: ['always', { exceptions: ['-'] }] },
		{ code: '//comment', options: ['never'] },
		{ code: '/*block*/', options: ['never'] },
	],
	invalid: [
		{
			code: '//comment',
			options: projectOptions,
			output: '// comment',
			errors: [
				{
					messageId: 'expectedSpaceAfter',
					data: { refChar: '//' },
				},
			],
		},
		{
			code: '/*block */',
			options: projectOptions,
			output: '/* block */',
			errors: [
				{
					messageId: 'expectedSpaceAfter',
					data: { refChar: '/*' },
				},
			],
		},
		{
			code: '///comment',
			options: projectOptions,
			output: '/// comment',
			errors: [
				{
					messageId: 'expectedSpaceAfter',
					data: { refChar: '///' },
				},
			],
		},
		{
			code: '/**JSDoc */',
			options: projectOptions,
			output: '/** JSDoc */',
			errors: [
				{
					messageId: 'expectedSpaceAfter',
					data: { refChar: '/**' },
				},
			],
		},
		// Without options there is no / marker
		{
			code: '///comment',
			output: '// /comment',
			errors: [
				{
					messageId: 'expectedSpaceAfter',
					data: { refChar: '//' },
				},
			],
		},
		{
			code: '//-text',
			options: ['always', { exceptions: ['-'] }],
			output: '// -text',
			errors: [
				{
					messageId: 'expectedExceptionAfter',
					data: { refChar: '//' },
				},
			],
		},
		{
			code: '// comment',
			options: ['never'],
			output: '//comment',
			errors: [
				{
					messageId: 'unexpectedSpaceAfter',
					data: { refChar: '//' },
				},
			],
		},
		{
			code: '/** comment */',
			options: ['never'],
			output: '/**comment */',
			errors: [
				{
					messageId: 'unexpectedSpaceAfterMarker',
					data: { refChar: '*' },
				},
			],
		},
	],
});
