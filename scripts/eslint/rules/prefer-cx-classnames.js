const CLASS_NAME_VARIABLE_PATTERN = /classname$/i;
const WHITESPACE_PATTERN = /\s/;

/** @type {import('eslint').Rule.RuleModule} */
const preferCxClassnames = {
	meta: {
		type: 'problem',
		docs: {
			description:
				'Require cx() to compose classNames instead of joining class strings by hand.',
		},
		messages: {
			templateLiteral:
				'Do not join classes with a template literal. Use cx() from @emotion/css so the last argument wins.',
			arrayJoin:
				"Do not join classes with .join(' '). Use cx() from @emotion/css, which also skips falsy values.",
			concatenation:
				'Do not join classes with +. Use cx() from @emotion/css so the last argument wins.',
		},
		schema: [],
	},

	create(context) {
		const hasWhitespaceString = (node) => {
			return (
				node.type === 'Literal' &&
				typeof node.value === 'string' &&
				WHITESPACE_PATTERN.test(node.value)
			);
		};

		const isJoinedTemplate = (node) => {
			return (
				node.type === 'TemplateLiteral' &&
				node.expressions.length > 0 &&
				node.quasis.some((quasi) => {
					return WHITESPACE_PATTERN.test(
						quasi.value.cooked ?? '',
					);
				})
			);
		};

		const isArrayJoin = (node) => {
			if (node.type !== 'CallExpression') return false;
			const { callee, arguments: args } = node;
			return (
				callee.type === 'MemberExpression' &&
				!callee.computed &&
				callee.property.name === 'join' &&
				args.length === 1 &&
				hasWhitespaceString(args[0])
			);
		};

		const isSpacedConcatenation = (node) => {
			if (
				node.type !== 'BinaryExpression' ||
				node.operator !== '+'
			) {
				return false;
			}
			const operands = [node.left, node.right];
			return operands.some((operand) => {
				return (
					hasWhitespaceString(operand) ||
					isSpacedConcatenation(operand) ||
					isJoinedTemplate(operand)
				);
			});
		};

		const collectCandidates = (node) => {
			if (node.type === 'ConditionalExpression') {
				return [
					...collectCandidates(node.consequent),
					...collectCandidates(node.alternate),
				];
			}
			if (node.type === 'LogicalExpression') {
				return [
					...collectCandidates(node.left),
					...collectCandidates(node.right),
				];
			}
			return [node];
		};

		const checkClassValue = (value) => {
			if (!value) return;
			for (const candidate of collectCandidates(value)) {
				if (isJoinedTemplate(candidate)) {
					context.report({
						node: candidate,
						messageId: 'templateLiteral',
					});
					continue;
				}
				if (isArrayJoin(candidate)) {
					context.report({
						node: candidate,
						messageId: 'arrayJoin',
					});
					continue;
				}
				if (isSpacedConcatenation(candidate)) {
					context.report({
						node: candidate,
						messageId: 'concatenation',
					});
				}
			}
		};

		const getKeyName = (key) => {
			if (key.type === 'Identifier') return key.name;
			if (key.type === 'Literal') return String(key.value);
			return null;
		};

		return {
			JSXAttribute(node) {
				if (node.name.name !== 'className') return;
				if (node.value?.type !== 'JSXExpressionContainer') return;
				checkClassValue(node.value.expression);
			},

			Property(node) {
				if (node.computed) return;
				if (getKeyName(node.key) !== 'className') return;
				checkClassValue(node.value);
			},

			VariableDeclarator(node) {
				if (node.id.type !== 'Identifier') return;
				if (!CLASS_NAME_VARIABLE_PATTERN.test(node.id.name))
					return;
				checkClassValue(node.init);
			},
		};
	},
};

export default preferCxClassnames;
