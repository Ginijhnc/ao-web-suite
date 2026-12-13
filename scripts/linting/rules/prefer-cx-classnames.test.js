import { RuleTester } from 'oxlint/plugins-dev';
import rule from './prefer-cx-classnames.js';

const tester = new RuleTester({
	languageOptions: {
		ecmaVersion: 'latest',
		sourceType: 'module',
		parserOptions: { ecmaFeatures: { jsx: true } },
	},
});

tester.run('prefer-cx-classnames', rule, {
	valid: [
		// cx composition is the expected pattern
		{ code: 'const el = <div className={cx(a, isOn && b)} />' },
		// A single class identifier
		{ code: 'const el = <div className={a} />' },
		// A static string className
		{ code: 'const el = <div className="foo bar" />' },
		// Ternary choosing between single classes
		{ code: 'const el = <div className={isOn ? a : b} />' },
		// Template literal building one class name, not joining several
		{ code: 'const el = <div className={`toast-${id}`} />' },
		// Joining with a non-space separator is not class composition
		{ code: 'const linksClassName = [a, b].join(",")' },
		// join(' ') outside any className sink is ignored
		{ code: 'const label = [first, last].join(" ")' },
		// Template literal outside any className sink is ignored
		{ code: 'const message = `${count} archivos`' },
		// Other JSX attributes are ignored
		{ code: 'const el = <div title={`${a} ${b}`} />' },
		// cx in an object className property
		{ code: 'toast(message, { className: cx(base, success) })' },
	],
	invalid: [
		// Template literal in a JSX className
		{
			code: 'const el = <div className={`${a} ${b}`} />',
			errors: [{ messageId: 'templateLiteral' }],
		},
		// Template literal inside a ternary branch
		{
			code: 'const el = <article className={isPending ? `${a} ${b}` : a} />',
			errors: [{ messageId: 'templateLiteral' }],
		},
		// Template literal on the right of a logical expression
		{
			code: 'const el = <div className={isOn && `${a} ${b}`} />',
			errors: [{ messageId: 'templateLiteral' }],
		},
		// Template literal in an object className property
		{
			code: 'toast(message, { className: `${base} ${success}` })',
			errors: [{ messageId: 'templateLiteral' }],
		},
		// filter(Boolean).join(' ') assigned to a *ClassName variable
		{
			code: 'const navItemClassName = [a, isOn ? b : undefined].filter(Boolean).join(" ")',
			errors: [{ messageId: 'arrayJoin' }],
		},
		// join(' ') directly in a JSX className
		{
			code: 'const el = <div className={[a, b].join(" ")} />',
			errors: [{ messageId: 'arrayJoin' }],
		},
		// String concatenation in a JSX className
		{
			code: 'const el = <div className={a + " " + b} />',
			errors: [{ messageId: 'concatenation' }],
		},
		// Concatenation assigned to a variable named className
		{
			code: 'const className = a + " " + b',
			errors: [{ messageId: 'concatenation' }],
		},
		// Both ternary branches joined by hand
		{
			code: 'const el = <div className={isOn ? `${a} ${b}` : [a, c].join(" ")} />',
			errors: [
				{ messageId: 'templateLiteral' },
				{ messageId: 'arrayJoin' },
			],
		},
	],
});
