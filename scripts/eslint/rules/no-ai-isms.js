const DIRECTIVE_PATTERN = /^\s*(eslint|@ts-|global\b|\/)/;
const CSS_TAGS = new Set(['css', 'keyframes', 'injectGlobal']);
const MODULE_SOURCE_PARENTS = new Set([
	'ImportDeclaration',
	'ExportNamedDeclaration',
	'ExportAllDeclaration',
	'ImportExpression',
]);
const INLINE_CODE_PATTERN = /`[^`\n]*`/g;
const HTML_ENTITY_PATTERN = /&#?\w+;/g;
const TRAILING_TEMPLATE_DELIMITER = /(`|\$\{)$/;
const JSDOC_LINE_PREFIX = /^\s*\*?/;
const PARSE_OPTIONS = {
	ecmaVersion: 'latest',
	sourceType: 'module',
	ecmaFeatures: { jsx: true },
	range: true,
	loc: true,
	tokens: true,
	comment: true,
};

const PATTERNS = [
	/—/g,
	/–/g,
	/(?<=[^\s-])\s+--\s+(?=[^\s-])|(?<=[A-Za-z])--(?=[A-Za-z])/g,
	/(?<=[\p{L}\p{N})\]}]);(?=\s|$)/gu,
];

const maskMatches = (text, pattern) => {
	return text.replace(pattern, (match) => {
		return ' '.repeat(match.length);
	});
};

/** @type {import('eslint').Rule.RuleModule} */
const noAiIsms = {
	meta: {
		type: 'suggestion',
		docs: {
			description:
				'Enforce a more natural writing style by banning em dashes, en dashes, "--" and semicolons in comments and strings.',
		},
		messages: {
			aiIsm: 'Avoid "{{found}}" to keep a natural writing style. Use a comma, colon, parentheses or a period instead.',
		},
		schema: [],
	},

	create(context) {
		const sourceCode = context.sourceCode;

		const scanText = (text, startOffset) => {
			for (const pattern of PATTERNS) {
				for (const match of text.matchAll(pattern)) {
					const start = startOffset + match.index;
					context.report({
						loc: {
							start: sourceCode.getLocFromIndex(start),
							end: sourceCode.getLocFromIndex(
								start + match[0].length,
							),
						},
						messageId: 'aiIsm',
						data: { found: match[0].trim() },
					});
				}
			}
		};

		const hasViolation = (text) => {
			return PATTERNS.some((pattern) => {
				return text.match(pattern) !== null;
			});
		};

		const parseSnippet = (text) => {
			const parser = context.languageOptions.parser;
			if (typeof parser.parseForESLint === 'function') {
				return parser.parseForESLint(text, PARSE_OPTIONS).ast;
			}
			return parser.parse(text, PARSE_OPTIONS);
		};

		const isBareIdentifier = (statement) => {
			return (
				statement.type === 'ExpressionStatement' &&
				statement.expression.type === 'Identifier'
			);
		};

		const isCommentedOutCode = (line) => {
			const text = line.replace(JSDOC_LINE_PREFIX, '').trim();
			if (text === '') return false;
			try {
				const program = parseSnippet(text);
				return !program.body.every(isBareIdentifier);
			} catch {
				return false;
			}
		};

		const checkComment = (comment) => {
			if (DIRECTIVE_PATTERN.test(comment.value)) return;
			let lineOffset = comment.range[0] + 2;
			for (const line of comment.value.split('\n')) {
				const text = maskMatches(line, INLINE_CODE_PATTERN);
				if (hasViolation(text) && !isCommentedOutCode(line)) {
					scanText(text, lineOffset);
				}
				lineOffset += line.length + 1;
			}
		};

		const isProseLiteral = (node) => {
			if (typeof node.value !== 'string') return false;
			if (MODULE_SOURCE_PARENTS.has(node.parent.type)) return false;
			return !(
				node.parent.type === 'ExpressionStatement' &&
				node.parent.directive
			);
		};

		const isCssTemplate = (templateLiteral) => {
			const parent = templateLiteral.parent;
			return (
				parent.type === 'TaggedTemplateExpression' &&
				parent.tag.type === 'Identifier' &&
				CSS_TAGS.has(parent.tag.name)
			);
		};

		return {
			Program() {
				sourceCode.getAllComments().forEach(checkComment);
			},
			Literal(node) {
				if (!isProseLiteral(node)) return;
				scanText(node.raw.slice(1, -1), node.range[0] + 1);
			},
			TemplateElement(node) {
				if (isCssTemplate(node.parent)) return;
				const text = sourceCode
					.getText(node)
					.replace(TRAILING_TEMPLATE_DELIMITER, '');
				scanText(text, node.range[0]);
			},
			JSXText(node) {
				const text = sourceCode.getText(node);
				scanText(
					maskMatches(text, HTML_ENTITY_PATTERN),
					node.range[0],
				);
			},
		};
	},
};

export default noAiIsms;
