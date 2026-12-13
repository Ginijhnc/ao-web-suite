const noRestrictedSyntax = {
	meta: {
		type: 'suggestion',
		docs: {
			description:
				'Disallow syntax matched by the given selectors (port of the core no-restricted-syntax rule).',
		},
		schema: {
			type: 'array',
			items: {
				type: 'object',
				properties: {
					selector: { type: 'string' },
					message: { type: 'string' },
				},
				required: ['selector'],
				additionalProperties: false,
			},
		},
	},

	create(context) {
		const visitors = {};
		for (const { selector, message } of context.options) {
			const report = (node) => {
				context.report({
					node,
					message:
						message ?? `Using '${selector}' is not allowed.`,
				});
			};
			const previous = visitors[selector];
			visitors[selector] = previous
				? (node) => {
						previous(node);
						report(node);
					}
				: report;
		}
		return visitors;
	},
};

export default noRestrictedSyntax;
