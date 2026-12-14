import { RuleTester } from 'oxlint/plugins-dev';
import rule from './naming-convention.js';

const projectOptions = [
	{ selector: 'default', format: ['camelCase'] },
	{
		selector: 'variable',
		format: ['camelCase', 'PascalCase', 'UPPER_CASE'],
	},
	{
		selector: 'parameter',
		format: ['camelCase'],
		leadingUnderscore: 'allow',
	},
	{ selector: 'typeLike', format: ['PascalCase'] },
	{ selector: 'enumMember', format: ['UPPER_CASE'] },
	{ selector: 'function', format: ['camelCase', 'PascalCase'] },
	{
		selector: 'objectLiteralProperty',
		format: ['camelCase', 'PascalCase', 'UPPER_CASE'],
	},
	{ selector: 'objectLiteralMethod', format: null },
	{
		selector: 'objectLiteralProperty',
		modifiers: ['requiresQuotes'],
		format: null,
	},
	{
		selector: 'typeProperty',
		modifiers: ['requiresQuotes'],
		format: null,
	},
	{ selector: 'import', format: ['camelCase', 'PascalCase'] },
];

const tester = new RuleTester({
	languageOptions: {
		ecmaVersion: 'latest',
		sourceType: 'module',
		parserOptions: { lang: 'ts' },
	},
});

const withOptions = (cases) => {
	return cases.map((testCase) => {
		return { options: projectOptions, ...testCase };
	});
};

const formatError = (type, name, formats) => {
	return {
		messageId: 'doesNotMatchFormat',
		data: { type, name, formats },
	};
};

tester.run('naming-convention', rule, {
	valid: withOptions([
		// Variables accept camelCase, PascalCase and UPPER_CASE
		{ code: 'const fooBar = 1, FooBar = 2, FOO_BAR = 3' },
		// Functions accept camelCase and PascalCase
		{ code: 'function doThing() {}\nfunction MyComponent() {}' },
		// Parameters allow one leading underscore
		{ code: 'const f = (_unused: number, value: number) => value' },
		// Destructured names follow the variable formats
		{
			code: 'const { fooBar, Nested: { innerValue }, ...rest } = obj\nconst [FIRST, second = 1] = list',
		},
		// Type-like names use PascalCase
		{
			code: 'type MyType = string\ninterface MyShape {}\nclass MyClass {}\nenum Mode { DARK_MODE }',
		},
		// Generic type parameters are type-like
		{ code: 'type Box<TValue> = { value: TValue }' },
		// Quoted keys that need quotes are exempt
		{ code: "const headers = { 'Content-Type': 'json', 'x-id': 1 }" },
		{ code: "type Headers = { 'Content-Type': string }" },
		// Object literal methods are exempt
		{ code: 'const api = { Do_Thing() {}, Other_One: () => 1 }' },
		// Object literal properties accept UPPER_CASE
		{ code: 'const map = { FOO_BAR: 1, fooBar: 2, FooBar: 3 }' },
		// Imports accept camelCase and PascalCase
		{
			code: "import React from 'react'\nimport * as path from 'node:path'\nimport { default as Thing } from './thing'",
		},
		// Named imports keep the exported name
		{ code: "import { some_name } from './module'" },
		// Keys in destructuring patterns are not object literal properties
		{ code: 'const { some_key: someKey } = obj' },
		// Computed keys are skipped
		{ code: "const obj = { ['some_key']: 1 }" },
	]),
	invalid: withOptions([
		{
			code: 'const foo_bar = 1',
			errors: [
				formatError(
					'Variable',
					'foo_bar',
					'camelCase, PascalCase, UPPER_CASE',
				),
			],
		},
		{
			code: 'function do_thing() {}',
			errors: [
				formatError(
					'Function',
					'do_thing',
					'camelCase, PascalCase',
				),
			],
		},
		// Only a single leading underscore is trimmed
		{
			code: 'const f = (__value: number) => __value',
			errors: [
				{
					messageId: 'doesNotMatchFormatTrimmed',
					data: {
						type: 'Parameter',
						name: '__value',
						processedName: '_value',
						formats: 'camelCase',
					},
				},
			],
		},
		{
			code: 'const f = (SomeValue: number) => SomeValue',
			errors: [formatError('Parameter', 'SomeValue', 'camelCase')],
		},
		// Underscores are not allowed on variables
		{
			code: 'const _hidden = 1',
			errors: [
				formatError(
					'Variable',
					'_hidden',
					'camelCase, PascalCase, UPPER_CASE',
				),
			],
		},
		{
			code: 'type myType = string',
			errors: [formatError('Type Alias', 'myType', 'PascalCase')],
		},
		{
			code: 'interface my_shape {}',
			errors: [formatError('Interface', 'my_shape', 'PascalCase')],
		},
		{
			code: 'class myClass {}',
			errors: [formatError('Class', 'myClass', 'PascalCase')],
		},
		{
			code: 'enum mode { Dark }',
			errors: [
				formatError('Enum', 'mode', 'PascalCase'),
				formatError('Enum Member', 'Dark', 'UPPER_CASE'),
			],
		},
		{
			code: 'type Box<t_value> = t_value',
			errors: [
				formatError('Type Parameter', 't_value', 'PascalCase'),
			],
		},
		// Class members fall back to the default camelCase
		{
			code: 'class Foo {\n\tMy_Prop = 1\n\t#Secret = 2\n\tget Value_Of() { return 1 }\n\tdo_it() {}\n}',
			errors: [
				formatError('Class Property', 'My_Prop', 'camelCase'),
				formatError('Class Property', 'Secret', 'camelCase'),
				formatError('Classic Accessor', 'Value_Of', 'camelCase'),
				formatError('Class Method', 'do_it', 'camelCase'),
			],
		},
		// Parameter properties are checked as members
		{
			code: 'class Foo {\n\tconstructor(private readonly My_Dep: number) {}\n}',
			errors: [
				formatError('Parameter Property', 'My_Dep', 'camelCase'),
			],
		},
		// Type members fall back to the default camelCase
		{
			code: 'type Shape = {\n\tSome_Prop: string\n\treadonly Other_Prop: number\n\tOn_Click: () => void\n\tdo_it(): void\n}',
			errors: [
				formatError('Type Property', 'Some_Prop', 'camelCase'),
				formatError('Type Property', 'Other_Prop', 'camelCase'),
				formatError('Type Method', 'On_Click', 'camelCase'),
				formatError('Type Method', 'do_it', 'camelCase'),
			],
		},
		{
			code: 'const obj = { some_key: 1 }',
			errors: [
				formatError(
					'Object Literal Property',
					'some_key',
					'camelCase, PascalCase, UPPER_CASE',
				),
			],
		},
		// Object literal accessors fall back to the default camelCase
		{
			code: 'const obj = { get Some_Value() { return 1 } }',
			errors: [
				formatError('Classic Accessor', 'Some_Value', 'camelCase'),
			],
		},
		// Numeric keys require quotes, so the default format fails
		{
			code: 'class Foo {\n\t1 = 2\n}',
			errors: [formatError('Class Property', '1', 'camelCase')],
		},
		{
			code: "import Some_Thing from './thing'",
			errors: [
				formatError(
					'Import',
					'Some_Thing',
					'camelCase, PascalCase',
				),
			],
		},
		{
			code: "import * as some_ns from './thing'",
			errors: [
				formatError('Import', 'some_ns', 'camelCase, PascalCase'),
			],
		},
		{
			code: "import { default as some_thing } from './thing'",
			errors: [
				formatError(
					'Import',
					'some_thing',
					'camelCase, PascalCase',
				),
			],
		},
	]),
});

tester.run('naming-convention (options)', rule, {
	valid: [
		// A filter match takes priority over the base selector
		{
			code: 'const __dirname = 1',
			options: [
				{ selector: 'variable', format: ['camelCase'] },
				{
					selector: 'variable',
					filter: '^__dirname$',
					format: null,
				},
			],
		},
		// Prefix is trimmed before the format check
		{
			code: 'const isReady = true',
			options: [
				{
					selector: 'variable',
					prefix: ['is'],
					format: ['PascalCase'],
				},
			],
		},
	],
	invalid: [
		{
			code: 'const ready = true',
			options: [
				{
					selector: 'variable',
					prefix: ['is', 'has'],
					format: ['camelCase'],
				},
			],
			errors: [
				{
					messageId: 'missingAffix',
					data: {
						type: 'Variable',
						name: 'ready',
						position: 'prefix',
						affixes: 'is, has',
					},
				},
			],
		},
		{
			code: 'const _value = 1',
			options: [
				{
					selector: 'variable',
					leadingUnderscore: 'forbid',
					format: ['camelCase'],
				},
			],
			errors: [{ messageId: 'unexpectedUnderscore' }],
		},
		{
			code: 'const value = 1',
			options: [
				{
					selector: 'variable',
					custom: { regex: '^val', match: false },
					format: ['camelCase'],
				},
			],
			errors: [{ messageId: 'satisfyCustom' }],
		},
	],
});
