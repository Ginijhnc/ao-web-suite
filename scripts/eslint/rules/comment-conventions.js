const JSDOC_MAX_WIDTH = 75;
const URL_PATTERN = /https?:\/\//;
const DIRECTIVE_PATTERN = /^\s*(eslint|@ts-|global\b|\/)/;

/** @type {import('eslint').Rule.RuleModule} */
const commentConventions = {
	meta: {
		type: 'suggestion',
		docs: {
			description:
				'Enforce JSDoc line width and /* */ for multiline comments.',
		},
		fixable: 'code',
		messages: {
			jsdocTooWide:
				'JSDoc line is {{length}} characters. Wrap JSDoc body lines at {{max}}.',
			lineCommentRun:
				'Use a single /* */ block instead of {{count}} consecutive // comments.',
		},
		schema: [],
	},

	create(context) {
		const sourceCode = context.sourceCode;

		const isOwnLine = (comment) => {
			const line = sourceCode.lines[comment.loc.start.line - 1];
			return line.slice(0, comment.loc.start.column).trim() === '';
		};

		const isCandidateLineComment = (comment) => {
			return (
				comment.type === 'Line' &&
				isOwnLine(comment) &&
				!DIRECTIVE_PATTERN.test(comment.value)
			);
		};

		const checkJsdocWidth = (comment) => {
			const isJsdoc =
				comment.type === 'Block' && comment.value.startsWith('*');
			if (!isJsdoc) return;

			const rawLines = comment.value.split(/\r?\n/);
			rawLines.forEach((rawLine, index) => {
				const body = rawLine.replace(/^\s*\*?\s?/, '').trimEnd();
				if (body.length <= JSDOC_MAX_WIDTH) return;
				if (URL_PATTERN.test(body)) return;

				const line = comment.loc.start.line + index;
				context.report({
					loc: {
						start: { line, column: 0 },
						end: {
							line,
							column: sourceCode.lines[line - 1].length,
						},
					},
					messageId: 'jsdocTooWide',
					data: { length: body.length, max: JSDOC_MAX_WIDTH },
				});
			});
		};

		const groupLineCommentRuns = (comments) => {
			const runs = [];
			let current = [];
			for (const comment of comments) {
				const previous = current.at(-1);
				const continuesRun =
					previous &&
					isCandidateLineComment(comment) &&
					comment.loc.start.line === previous.loc.start.line + 1;

				if (continuesRun) {
					current.push(comment);
					continue;
				}
				if (current.length > 1) runs.push(current);
				current = isCandidateLineComment(comment) ? [comment] : [];
			}
			if (current.length > 1) runs.push(current);
			return runs;
		};

		const buildBlockComment = (run) => {
			const [first] = run;
			const indent = sourceCode.lines[
				first.loc.start.line - 1
			].slice(0, first.loc.start.column);
			const texts = run.map((comment) => {
				return comment.value.trim();
			});
			const body = texts.join(`\n${indent}   `);
			return `/* ${body} */`;
		};

		const reportRun = (run) => {
			const first = run[0];
			const last = run.at(-1);
			const canFix = run.every((comment) => {
				return !comment.value.includes('*/');
			});

			context.report({
				loc: { start: first.loc.start, end: last.loc.end },
				messageId: 'lineCommentRun',
				data: { count: run.length },
				fix: canFix
					? (fixer) => {
							return fixer.replaceTextRange(
								[first.range[0], last.range[1]],
								buildBlockComment(run),
							);
						}
					: null,
			});
		};

		return {
			Program() {
				const comments = sourceCode.getAllComments();
				comments.forEach(checkJsdocWidth);
				groupLineCommentRuns(comments).forEach(reportRun);
			},
		};
	},
};

export default commentConventions;
