const escapeRegExp = (text) => {
	return text.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

const createAlwaysPattern = (markers, exceptions) => {
	const markerGroup = `(?:${markers.map(escapeRegExp).join('|')})?`;
	if (exceptions.length === 0) {
		return new RegExp(`^${markerGroup}\\s`, 'u');
	}
	const exceptionGroup = exceptions
		.map((exception) => {
			return `${escapeRegExp(exception)}+`;
		})
		.join('|');
	return new RegExp(
		`^${markerGroup}(?:\\s|(?:${exceptionGroup})(?:$|[\\n\\r\\u2028\\u2029]))`,
		'u',
	);
};

const spacedComment = {
	meta: {
		type: 'suggestion',
		docs: {
			description:
				'Enforce consistent spacing after the // or /* in a comment (port of the core spaced-comment rule).',
		},
		fixable: 'whitespace',
		messages: {
			expectedSpaceAfter:
				"Expected space or tab after '{{refChar}}' in comment.",
			expectedExceptionAfter:
				"Expected exception block, space or tab after '{{refChar}}' in comment.",
			unexpectedSpaceAfter:
				"Unexpected space or tab after '{{refChar}}' in comment.",
			unexpectedSpaceAfterMarker:
				'Unexpected space or tab after marker ({{refChar}}) in comment.',
		},
		schema: [
			{ enum: ['always', 'never'] },
			{
				type: 'object',
				properties: {
					markers: { type: 'array', items: { type: 'string' } },
					exceptions: {
						type: 'array',
						items: { type: 'string' },
					},
				},
				additionalProperties: false,
			},
		],
	},

	create(context) {
		const { sourceCode } = context;
		const requireSpace = context.options[0] !== 'never';
		const config = context.options[1] ?? {};
		const configuredMarkers = config.markers ?? [];
		const markers = configuredMarkers.includes('*')
			? configuredMarkers
			: [...configuredMarkers, '*'];
		const exceptions = config.exceptions ?? [];
		const markerAlternatives = markers.map(escapeRegExp).join('|');
		const alwaysPattern = createAlwaysPattern(markers, exceptions);
		const neverPattern = new RegExp(
			`^(${markerAlternatives})?[ \\t]+`,
			'u',
		);
		const captureMarker = new RegExp(`^(${markerAlternatives})`, 'u');

		const checkAlways = (comment, identifier) => {
			if (alwaysPattern.test(comment.value)) return;
			const marker = captureMarker.exec(comment.value)?.[0] ?? '';
			const start = comment.range[0];
			context.report({
				loc: comment.loc,
				messageId:
					exceptions.length > 0
						? 'expectedExceptionAfter'
						: 'expectedSpaceAfter',
				data: { refChar: identifier + marker },
				fix: (fixer) => {
					return fixer.insertTextAfterRange(
						[start, start + 2 + marker.length],
						' ',
					);
				},
			});
		};

		const checkNever = (comment, identifier) => {
			const match = neverPattern.exec(comment.value);
			if (!match) return;
			const marker = match[1] ?? '';
			const start = comment.range[0];
			context.report({
				loc: comment.loc,
				messageId: marker
					? 'unexpectedSpaceAfterMarker'
					: 'unexpectedSpaceAfter',
				data: { refChar: marker || identifier },
				fix: (fixer) => {
					return fixer.replaceTextRange(
						[start, start + 2 + match[0].length],
						identifier + marker,
					);
				},
			});
		};

		const checkComment = (comment) => {
			if (comment.value.length === 0) return;
			if (markers.includes(comment.value)) return;
			const identifier = comment.type === 'Block' ? '/*' : '//';
			if (requireSpace) {
				checkAlways(comment, identifier);
				return;
			}
			checkNever(comment, identifier);
		};

		return {
			Program() {
				sourceCode
					.getAllComments()
					.filter((comment) => {
						return comment.type !== 'Shebang';
					})
					.forEach(checkComment);
			},
		};
	},
};

export default spacedComment;
