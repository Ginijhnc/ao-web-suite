import path from 'node:path';

const pageHooksPattern =
	/(?:^|\/)src\/components\/pages\/([^/]+)\/_hooks\/([^/]+)/;
const importerPagePattern = /(?:^|\/)src\/components\/pages\/([^/]+)\//;

const toPosix = (filePath) => {
	return filePath.replace(/\\/g, '/');
};

const resolveSource = (source, filename) => {
	if (source.startsWith('@Components/')) {
		return source.replace('@Components/', 'src/components/');
	}

	if (source.startsWith('.')) {
		return path.posix.resolve(path.posix.dirname(filename), source);
	}

	return null;
};

/** @type {import('eslint').Rule.RuleModule} */
const noCrossPageHookImport = {
	meta: {
		type: 'problem',
		docs: {
			description:
				"Disallow importing hooks from another page's _hooks folder.",
		},
		messages: {
			crossPageHookImport:
				"'{{hookName}}' belongs to the '{{ownerPage}}' page and can only be used inside src/components/pages/{{ownerPage}}. If this hook is meant to be shared across multiple pages, move it to the global hooks folder (src/hooks) and import it from '@Hooks/{{hookName}}'.",
		},
		schema: [],
	},

	create(context) {
		const filename = toPosix(context.filename);
		const importerPage = importerPagePattern.exec(filename)?.[1];

		const check = (sourceNode) => {
			if (!sourceNode) return;
			if (sourceNode.type !== 'Literal') return;
			if (typeof sourceNode.value !== 'string') return;

			const resolved = resolveSource(sourceNode.value, filename);
			if (!resolved) return;

			const match = pageHooksPattern.exec(resolved);
			if (!match) return;

			const [, ownerPage, hookFile] = match;
			if (ownerPage === importerPage) return;

			context.report({
				node: sourceNode,
				messageId: 'crossPageHookImport',
				data: {
					hookName: hookFile.replace(/\.[^.]+$/, ''),
					ownerPage,
				},
			});
		};

		return {
			ImportDeclaration(node) {
				check(node.source);
			},
			ExportNamedDeclaration(node) {
				check(node.source);
			},
			ExportAllDeclaration(node) {
				check(node.source);
			},
			ImportExpression(node) {
				check(node.source);
			},
		};
	},
};

export default noCrossPageHookImport;
