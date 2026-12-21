import path from 'node:path';

const featureHooksPattern =
	/(?:^|\/)src\/features\/([^/]+)\/_hooks\/([^/]+)/;
const importerFeaturePattern = /(?:^|\/)src\/features\/([^/]+)\//;

const toPosix = (filePath) => {
	return filePath.replace(/\\/g, '/');
};

const resolveSource = (source, filename) => {
	if (source.startsWith('@Features/')) {
		return source.replace('@Features/', 'src/features/');
	}

	if (source.startsWith('.')) {
		return path.posix.resolve(path.posix.dirname(filename), source);
	}

	return null;
};

const noCrossFeatureHookImport = {
	meta: {
		type: 'problem',
		docs: {
			description:
				"Disallow importing hooks from another feature's _hooks folder.",
		},
		messages: {
			crossFeatureHookImport:
				"'{{hookName}}' belongs to the '{{ownerFeature}}' feature and can only be used inside src/features/{{ownerFeature}}. If this hook is meant to be shared across multiple features, move it to the global hooks folder (src/hooks) and import it from '@Hooks/{{hookName}}'.",
		},
		schema: [],
	},

	create(context) {
		const filename = toPosix(context.filename);
		const importerFeature = importerFeaturePattern.exec(filename)?.[1];

		const check = (sourceNode) => {
			if (!sourceNode) return;
			if (sourceNode.type !== 'Literal') return;
			if (typeof sourceNode.value !== 'string') return;

			const resolved = resolveSource(sourceNode.value, filename);
			if (!resolved) return;

			const match = featureHooksPattern.exec(resolved);
			if (!match) return;

			const [, ownerFeature, hookFile] = match;
			if (ownerFeature === importerFeature) return;

			context.report({
				node: sourceNode,
				messageId: 'crossFeatureHookImport',
				data: {
					hookName: hookFile.replace(/\.[^.]+$/, ''),
					ownerFeature,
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

export default noCrossFeatureHookImport;
