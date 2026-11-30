/** @type {import('eslint').Rule.RuleModule} */
const noDefaultExportComponent = {
	meta: {
		type: 'suggestion',
		docs: {
			description:
				'Disallow default exports for React components. Use named exports instead.',
		},
		messages: {
			noDefaultExport:
				'Do not default-export "{{name}}". Use a named export instead (e.g. `export const {{name}} = ...`).',
			noAnonymousDefaultExport:
				'Do not default-export an anonymous component. Use a named export instead.',
		},
		schema: [],
	},

	create(context) {
		const isPascalCase = (name) => {
			return /^[A-Z]/.test(name);
		};

		return {
			ExportDefaultDeclaration(node) {
				const declaration = node.declaration;

				if (declaration.type === 'Identifier') {
					if (!isPascalCase(declaration.name)) return;

					context.report({
						node,
						messageId: 'noDefaultExport',
						data: { name: declaration.name },
					});
					return;
				}

				if (
					declaration.type === 'FunctionDeclaration' &&
					declaration.id
				) {
					if (!isPascalCase(declaration.id.name)) return;

					context.report({
						node,
						messageId: 'noDefaultExport',
						data: { name: declaration.id.name },
					});
					return;
				}

				if (
					declaration.type === 'FunctionDeclaration' &&
					!declaration.id
				) {
					context.report({
						node,
						messageId: 'noAnonymousDefaultExport',
					});
					return;
				}

				if (
					declaration.type === 'ArrowFunctionExpression' ||
					declaration.type === 'FunctionExpression'
				) {
					context.report({
						node,
						messageId: 'noAnonymousDefaultExport',
					});
				}
			},
		};
	},
};

export default noDefaultExportComponent;
