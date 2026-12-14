const PREDEFINED_FORMATS = {
	camelCase: 1,
	strictCamelCase: 2,
	PascalCase: 3,
	StrictPascalCase: 4,
	snake_case: 5,
	UPPER_CASE: 6,
};

const UNDERSCORE_OPTIONS = {
	forbid: 1,
	allow: 2,
	require: 3,
	requireDouble: 4,
	allowDouble: 5,
	allowSingleOrDouble: 6,
};

const SELECTORS = {
	variable: 1,
	function: 2,
	parameter: 4,
	parameterProperty: 8,
	classicAccessor: 16,
	enumMember: 32,
	classMethod: 64,
	objectLiteralMethod: 128,
	typeMethod: 256,
	classProperty: 512,
	objectLiteralProperty: 1024,
	typeProperty: 2048,
	autoAccessor: 4096,
	class: 8192,
	interface: 16384,
	typeAlias: 32768,
	enum: 65536,
	typeParameter: 131072,
	import: 262144,
};

const META_SELECTORS = {
	default: -1,
	variableLike: 7,
	memberLike: 8184,
	typeLike: 253952,
	method: 448,
	property: 3584,
	accessor: 4112,
};

const MODIFIERS = {
	const: 1,
	readonly: 2,
	static: 4,
	public: 8,
	protected: 16,
	private: 32,
	'#private': 64,
	abstract: 128,
	destructured: 256,
	global: 512,
	exported: 1024,
	unused: 2048,
	requiresQuotes: 4096,
	override: 8192,
	async: 16384,
	default: 32768,
	namespace: 65536,
};

const FILTER_WEIGHT = 1 << 30;
const IDENTIFIER_PATTERN = /^[\p{ID_Start}$_][\p{ID_Continue}$‌‍]*$/u;

const FORMAT_NAMES = Object.fromEntries(
	Object.entries(PREDEFINED_FORMATS).map(([name, value]) => {
		return [value, name];
	}),
);

const isUppercaseChar = (char) => {
	return char === char.toUpperCase() && char !== char.toLowerCase();
};

const hasStrictCamelHumps = (name, startsUpper) => {
	if (name.startsWith('_')) return false;
	let isUpper = startsUpper;
	for (let i = 1; i < name.length; ++i) {
		if (name[i] === '_') return false;
		if (isUpper === isUppercaseChar(name[i])) {
			if (isUpper) return false;
		} else {
			isUpper = !isUpper;
		}
	}
	return true;
};

const hasValidUnderscores = (name) => {
	if (name.startsWith('_')) return false;
	let wasUnderscore = false;
	for (let i = 1; i < name.length; ++i) {
		const isUnderscore = name[i] === '_';
		if (isUnderscore && wasUnderscore) return false;
		wasUnderscore = isUnderscore;
	}
	return !wasUnderscore;
};

const FORMAT_CHECKS = {
	[PREDEFINED_FORMATS.camelCase]: (name) => {
		return (
			name.length === 0 ||
			(name[0] === name[0].toLowerCase() && !name.includes('_'))
		);
	},
	[PREDEFINED_FORMATS.strictCamelCase]: (name) => {
		return (
			name.length === 0 ||
			(name[0] === name[0].toLowerCase() &&
				hasStrictCamelHumps(name, false))
		);
	},
	[PREDEFINED_FORMATS.PascalCase]: (name) => {
		return (
			name.length === 0 ||
			(name[0] === name[0].toUpperCase() && !name.includes('_'))
		);
	},
	[PREDEFINED_FORMATS.StrictPascalCase]: (name) => {
		return (
			name.length === 0 ||
			(name[0] === name[0].toUpperCase() &&
				hasStrictCamelHumps(name, true))
		);
	},
	[PREDEFINED_FORMATS.snake_case]: (name) => {
		return (
			name.length === 0 ||
			(name === name.toLowerCase() && hasValidUnderscores(name))
		);
	},
	[PREDEFINED_FORMATS.UPPER_CASE]: (name) => {
		return (
			name.length === 0 ||
			(name === name.toUpperCase() && hasValidUnderscores(name))
		);
	},
};

const isMetaSelector = (selector) => {
	return Object.values(META_SELECTORS).includes(selector);
};

const isMethodOrPropertySelector = (selector) => {
	return (
		selector === META_SELECTORS.method ||
		selector === META_SELECTORS.property
	);
};

const selectorTypeToMessageString = (selectorType) => {
	const spaced = selectorType.replaceAll(/([A-Z])/g, ' $1');
	return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};

const toRegexOption = (option) => {
	if (option == null) return null;
	if (typeof option === 'string') {
		return { match: true, regex: new RegExp(option, 'u') };
	}
	return { match: option.match, regex: new RegExp(option.regex, 'u') };
};

const normalizeOption = (option) => {
	if (option.types) {
		throw new Error(
			'local/naming-convention: the "types" option needs type information and is not supported.',
		);
	}
	if (option.modifiers?.includes('unused')) {
		throw new Error(
			'local/naming-convention: the "unused" modifier is not supported.',
		);
	}
	let weight = 0;
	option.modifiers?.forEach((modifier) => {
		weight |= MODIFIERS[modifier];
	});
	if (option.filter) weight |= FILTER_WEIGHT;
	const normalized = {
		custom: toRegexOption(option.custom),
		filter: toRegexOption(option.filter),
		format: option.format
			? option.format.map((format) => {
					return PREDEFINED_FORMATS[format];
				})
			: null,
		leadingUnderscore:
			option.leadingUnderscore != null
				? UNDERSCORE_OPTIONS[option.leadingUnderscore]
				: null,
		trailingUnderscore:
			option.trailingUnderscore != null
				? UNDERSCORE_OPTIONS[option.trailingUnderscore]
				: null,
		modifiers:
			option.modifiers?.map((modifier) => {
				return MODIFIERS[modifier];
			}) ?? null,
		prefix: option.prefix?.length ? option.prefix : null,
		suffix: option.suffix?.length ? option.suffix : null,
		modifierWeight: weight,
	};
	const selectors = Array.isArray(option.selector)
		? option.selector
		: [option.selector];
	return selectors.map((selector) => {
		return {
			...normalized,
			selector:
				selector in META_SELECTORS
					? META_SELECTORS[selector]
					: SELECTORS[selector],
		};
	});
};

const compareConfigs = (a, b) => {
	if (a.selector === b.selector) {
		return b.modifierWeight - a.modifierWeight;
	}
	const aIsMeta = isMetaSelector(a.selector);
	const bIsMeta = isMetaSelector(b.selector);
	if (aIsMeta !== bIsMeta) return aIsMeta ? 1 : -1;
	const aIsMethodOrProperty = isMethodOrPropertySelector(a.selector);
	const bIsMethodOrProperty = isMethodOrPropertySelector(b.selector);
	if (aIsMethodOrProperty !== bIsMethodOrProperty) {
		return aIsMethodOrProperty ? -1 : 1;
	}
	return b.selector - a.selector;
};

const getName = (node) => {
	return node.type === 'Identifier' || node.type === 'PrivateIdentifier'
		? node.name
		: `${node.value}`;
};

const requiresQuoting = (node) => {
	return !IDENTIFIER_PATTERN.test(getName(node));
};

const createValidator = (type, context, allConfigs) => {
	const selectorType = SELECTORS[type];
	const configs = allConfigs
		.filter((config) => {
			return (
				(config.selector & selectorType) !== 0 ||
				config.selector === META_SELECTORS.default
			);
		})
		.sort(compareConfigs);

	const formatReportData = ({
		affixes,
		count,
		custom,
		formats,
		originalName,
		position,
		processedName,
	}) => {
		const regexMatch = custom?.match ? 'match' : 'not match';
		return {
			affixes: affixes?.join(', '),
			count,
			formats: formats
				?.map((format) => {
					return FORMAT_NAMES[format];
				})
				.join(', '),
			name: originalName,
			position,
			processedName,
			regex: custom?.regex.toString(),
			regexMatch: custom ? regexMatch : null,
			type: selectorTypeToMessageString(type),
		};
	};

	const validateUnderscore = (
		position,
		config,
		name,
		node,
		originalName,
	) => {
		const option =
			position === 'leading'
				? config.leadingUnderscore
				: config.trailingUnderscore;
		if (!option) return name;
		const isLeading = position === 'leading';
		const hasSingle = isLeading
			? name.startsWith('_')
			: name.endsWith('_');
		const hasDouble = isLeading
			? name.startsWith('__')
			: name.endsWith('__');
		const trim = (length) => {
			return isLeading ? name.slice(length) : name.slice(0, -length);
		};
		const report = (messageId, count) => {
			context.report({
				data: formatReportData({ count, originalName, position }),
				messageId,
				node,
			});
			return null;
		};
		switch (option) {
			case UNDERSCORE_OPTIONS.allow:
				return hasSingle ? trim(1) : name;
			case UNDERSCORE_OPTIONS.allowDouble:
				return hasDouble ? trim(2) : name;
			case UNDERSCORE_OPTIONS.allowSingleOrDouble:
				if (hasDouble) return trim(2);
				return hasSingle ? trim(1) : name;
			case UNDERSCORE_OPTIONS.forbid:
				return hasSingle
					? report('unexpectedUnderscore', 'one')
					: name;
			case UNDERSCORE_OPTIONS.require:
				return hasSingle
					? trim(1)
					: report('missingUnderscore', 'one');
			case UNDERSCORE_OPTIONS.requireDouble:
				return hasDouble
					? trim(2)
					: report('missingUnderscore', 'two');
			default:
				return name;
		}
	};

	const validateAffix = (position, config, name, node, originalName) => {
		const affixes = config[position];
		if (!affixes) return name;
		for (const affix of affixes) {
			if (position === 'prefix' && name.startsWith(affix)) {
				return name.slice(affix.length);
			}
			if (position === 'suffix' && name.endsWith(affix)) {
				return name.slice(0, -affix.length);
			}
		}
		context.report({
			data: formatReportData({ affixes, originalName, position }),
			messageId: 'missingAffix',
			node,
		});
		return null;
	};

	const validateCustom = (config, name, node, originalName) => {
		const custom = config.custom;
		if (!custom) return true;
		if (custom.regex.test(name) === custom.match) return true;
		context.report({
			data: formatReportData({ custom, originalName }),
			messageId: 'satisfyCustom',
			node,
		});
		return false;
	};

	const validateFormat = (
		config,
		name,
		node,
		originalName,
		modifiers,
	) => {
		const formats = config.format;
		if (!formats?.length) return true;
		const matches =
			!modifiers.has(MODIFIERS.requiresQuotes) &&
			formats.some((format) => {
				return FORMAT_CHECKS[format](name);
			});
		if (matches) return true;
		context.report({
			data: formatReportData({
				formats,
				originalName,
				processedName: name,
			}),
			messageId:
				originalName === name
					? 'doesNotMatchFormat'
					: 'doesNotMatchFormatTrimmed',
			node,
		});
		return false;
	};

	const validateWithConfig = (config, node, originalName, modifiers) => {
		let name = validateUnderscore(
			'leading',
			config,
			originalName,
			node,
			originalName,
		);
		if (name == null) return;
		name = validateUnderscore(
			'trailing',
			config,
			name,
			node,
			originalName,
		);
		if (name == null) return;
		name = validateAffix('prefix', config, name, node, originalName);
		if (name == null) return;
		name = validateAffix('suffix', config, name, node, originalName);
		if (name == null) return;
		if (!validateCustom(config, name, node, originalName)) return;
		validateFormat(config, name, node, originalName, modifiers);
	};

	return (node, modifiers = new Set()) => {
		const originalName = getName(node);
		const config = configs.find((candidate) => {
			if (
				candidate.filter &&
				candidate.filter.regex.test(originalName) !==
					candidate.filter.match
			) {
				return false;
			}
			return !candidate.modifiers?.some((modifier) => {
				return !modifiers.has(modifier);
			});
		});
		if (!config) return;
		validateWithConfig(config, node, originalName, modifiers);
	};
};

const getIdentifiersFromPattern = (pattern) => {
	switch (pattern?.type) {
		case 'Identifier':
			return [pattern];
		case 'ObjectPattern':
			return pattern.properties.flatMap((property) => {
				return getIdentifiersFromPattern(
					property.type === 'RestElement'
						? property.argument
						: property.value,
				);
			});
		case 'ArrayPattern':
			return pattern.elements.flatMap(getIdentifiersFromPattern);
		case 'AssignmentPattern':
			return getIdentifiersFromPattern(pattern.left);
		case 'RestElement':
			return getIdentifiersFromPattern(pattern.argument);
		default:
			return [];
	}
};

const isDestructured = (id) => {
	const parent = id.parent;
	if (parent.type === 'Property' && parent.shorthand) return true;
	return (
		parent.type === 'AssignmentPattern' &&
		parent.parent.type === 'Property' &&
		parent.parent.shorthand
	);
};

const isGlobal = (scope) => {
	return scope?.type === 'global' || scope?.type === 'module';
};

const EXPORT_PARENTS = new Set([
	'ExportDefaultDeclaration',
	'ExportNamedDeclaration',
]);
const EXPORT_REFERENCE_PARENTS = new Set([
	'ExportDefaultDeclaration',
	'ExportSpecifier',
]);

const isExported = (node, name, scope) => {
	if (EXPORT_PARENTS.has(node?.parent?.type)) return true;
	const variable = scope?.set.get(name);
	if (!variable) return false;
	return variable.references.some((reference) => {
		return EXPORT_REFERENCE_PARENTS.has(
			reference.identifier.parent.type,
		);
	});
};

const FUNCTION_VALUE_TYPES = new Set([
	'ArrowFunctionExpression',
	'FunctionExpression',
	'TSEmptyBodyFunctionExpression',
]);
const ABSTRACT_MEMBER_TYPES = new Set([
	'TSAbstractPropertyDefinition',
	'TSAbstractMethodDefinition',
	'TSAbstractAccessorProperty',
]);

const getMemberModifiers = (node) => {
	const modifiers = new Set();
	if (node.key?.type === 'PrivateIdentifier') {
		modifiers.add(MODIFIERS['#private']);
	} else {
		modifiers.add(MODIFIERS[node.accessibility ?? 'public']);
	}
	if (node.static) modifiers.add(MODIFIERS.static);
	if (node.readonly) modifiers.add(MODIFIERS.readonly);
	if (node.override) modifiers.add(MODIFIERS.override);
	if (ABSTRACT_MEMBER_TYPES.has(node.type)) {
		modifiers.add(MODIFIERS.abstract);
	}
	return modifiers;
};

const isAsyncMember = (node) => {
	return Boolean(node.value?.async);
};

const isAsyncVariable = (id) => {
	return Boolean(id.parent.async || id.parent.init?.async);
};

const DEFAULT_OPTIONS = [
	{
		format: ['camelCase'],
		leadingUnderscore: 'allow',
		selector: 'default',
		trailingUnderscore: 'allow',
	},
	{ format: ['camelCase', 'PascalCase'], selector: 'import' },
	{
		format: ['camelCase', 'UPPER_CASE'],
		leadingUnderscore: 'allow',
		selector: 'variable',
		trailingUnderscore: 'allow',
	},
	{ format: ['PascalCase'], selector: 'typeLike' },
];

const SELECTOR_NAMES = [
	...Object.keys(SELECTORS),
	...Object.keys(META_SELECTORS),
];
const UNDERSCORE_NAMES = Object.keys(UNDERSCORE_OPTIONS);
const REGEX_OPTION_SCHEMA = {
	oneOf: [
		{ type: 'string' },
		{
			type: 'object',
			properties: {
				regex: { type: 'string' },
				match: { type: 'boolean' },
			},
			required: ['regex', 'match'],
			additionalProperties: false,
		},
	],
};

const namingConvention = {
	meta: {
		type: 'suggestion',
		docs: {
			description:
				'Enforce naming conventions (port of @typescript-eslint/naming-convention without type-aware options).',
		},
		messages: {
			doesNotMatchFormat:
				'{{type}} name `{{name}}` must match one of the following formats: {{formats}}',
			doesNotMatchFormatTrimmed:
				'{{type}} name `{{name}}` trimmed as `{{processedName}}` must match one of the following formats: {{formats}}',
			missingAffix:
				'{{type}} name `{{name}}` must have one of the following {{position}}es: {{affixes}}',
			missingUnderscore:
				'{{type}} name `{{name}}` must have {{count}} {{position}} underscore(s).',
			satisfyCustom:
				'{{type}} name `{{name}}` must {{regexMatch}} the RegExp: {{regex}}',
			unexpectedUnderscore:
				'{{type}} name `{{name}}` must not have a {{position}} underscore.',
		},
		schema: {
			type: 'array',
			items: {
				type: 'object',
				properties: {
					selector: {
						oneOf: [
							{ enum: SELECTOR_NAMES },
							{
								type: 'array',
								items: { enum: SELECTOR_NAMES },
							},
						],
					},
					format: {
						oneOf: [
							{ type: 'null' },
							{
								type: 'array',
								items: {
									enum: Object.keys(PREDEFINED_FORMATS),
								},
							},
						],
					},
					modifiers: {
						type: 'array',
						items: { enum: Object.keys(MODIFIERS) },
					},
					leadingUnderscore: { enum: UNDERSCORE_NAMES },
					trailingUnderscore: { enum: UNDERSCORE_NAMES },
					prefix: { type: 'array', items: { type: 'string' } },
					suffix: { type: 'array', items: { type: 'string' } },
					custom: REGEX_OPTION_SCHEMA,
					filter: REGEX_OPTION_SCHEMA,
					types: { type: 'array' },
				},
				required: ['selector', 'format'],
				additionalProperties: false,
			},
		},
	},

	create(context) {
		const options =
			context.options.length > 0 ? context.options : DEFAULT_OPTIONS;
		const normalizedOptions = options.flatMap(normalizeOption);
		const validators = Object.fromEntries(
			Object.keys(SELECTORS).map((type) => {
				return [
					type,
					createValidator(type, context, normalizedOptions),
				];
			}),
		);
		const { sourceCode } = context;

		const handleMember = (validator, node, modifiers) => {
			if (requiresQuoting(node.key)) {
				modifiers.add(MODIFIERS.requiresQuotes);
			}
			validator(node.key, modifiers);
		};

		const checkNamedFunction = (node) => {
			if (node.id == null) return;
			const modifiers = new Set();
			const scope = sourceCode.getScope(node).upper;
			if (isGlobal(scope)) modifiers.add(MODIFIERS.global);
			if (isExported(node, node.id.name, scope)) {
				modifiers.add(MODIFIERS.exported);
			}
			if (node.async) modifiers.add(MODIFIERS.async);
			validators.function(node.id, modifiers);
		};

		const checkParameters = (node) => {
			node.params.forEach((param) => {
				if (param.type === 'TSParameterProperty') return;
				getIdentifiersFromPattern(param).forEach((id) => {
					const modifiers = new Set();
					if (isDestructured(id)) {
						modifiers.add(MODIFIERS.destructured);
					}
					validators.parameter(id, modifiers);
				});
			});
		};

		const checkFunction = (node) => {
			if (node.type !== 'ArrowFunctionExpression') {
				checkNamedFunction(node);
			}
			checkParameters(node);
		};

		const checkClassMember = (node) => {
			if (node.computed) return;
			const modifiers = getMemberModifiers(node);
			if (FUNCTION_VALUE_TYPES.has(node.value?.type)) {
				if (isAsyncMember(node)) modifiers.add(MODIFIERS.async);
				handleMember(validators.classMethod, node, modifiers);
				return;
			}
			handleMember(validators.classProperty, node, modifiers);
		};

		const checkClassMethod = (node) => {
			if (node.computed) return;
			const modifiers = getMemberModifiers(node);
			if (node.kind === 'get' || node.kind === 'set') {
				handleMember(validators.classicAccessor, node, modifiers);
				return;
			}
			if (node.kind !== 'method') return;
			if (isAsyncMember(node)) modifiers.add(MODIFIERS.async);
			handleMember(validators.classMethod, node, modifiers);
		};

		const checkAutoAccessor = (node) => {
			if (node.computed) return;
			handleMember(
				validators.autoAccessor,
				node,
				getMemberModifiers(node),
			);
		};

		const checkTypeLikeDeclaration = (validator, node, scope) => {
			const modifiers = new Set();
			if (isExported(node, node.id.name, scope)) {
				modifiers.add(MODIFIERS.exported);
			}
			validator(node.id, modifiers);
		};

		const checkClass = (node) => {
			if (node.id == null) return;
			const modifiers = new Set();
			const scope = sourceCode.getScope(node).upper;
			if (node.abstract) modifiers.add(MODIFIERS.abstract);
			if (isExported(node, node.id.name, scope)) {
				modifiers.add(MODIFIERS.exported);
			}
			validators.class(node.id, modifiers);
		};

		return {
			FunctionDeclaration: checkFunction,
			TSDeclareFunction: checkFunction,
			FunctionExpression: checkFunction,
			ArrowFunctionExpression: checkFunction,
			TSEmptyBodyFunctionExpression: checkParameters,

			ImportDefaultSpecifier(node) {
				validators.import(
					node.local,
					new Set([MODIFIERS.default]),
				);
			},
			ImportNamespaceSpecifier(node) {
				validators.import(
					node.local,
					new Set([MODIFIERS.namespace]),
				);
			},
			ImportSpecifier(node) {
				if (
					node.imported.type === 'Identifier' &&
					node.imported.name !== 'default'
				) {
					return;
				}
				validators.import(
					node.local,
					new Set([MODIFIERS.default]),
				);
			},

			VariableDeclarator(node) {
				const declaration = node.parent;
				const baseModifiers = new Set();
				if (declaration.kind === 'const') {
					baseModifiers.add(MODIFIERS.const);
				}
				if (isGlobal(sourceCode.getScope(node))) {
					baseModifiers.add(MODIFIERS.global);
				}
				getIdentifiersFromPattern(node.id).forEach((id) => {
					const modifiers = new Set(baseModifiers);
					if (isDestructured(id)) {
						modifiers.add(MODIFIERS.destructured);
					}
					if (
						isExported(
							declaration,
							id.name,
							sourceCode.getScope(id),
						)
					) {
						modifiers.add(MODIFIERS.exported);
					}
					if (isAsyncVariable(id))
						modifiers.add(MODIFIERS.async);
					validators.variable(id, modifiers);
				});
			},

			PropertyDefinition: checkClassMember,
			TSAbstractPropertyDefinition: checkClassMember,
			MethodDefinition: checkClassMethod,
			TSAbstractMethodDefinition: checkClassMethod,
			AccessorProperty: checkAutoAccessor,
			TSAbstractAccessorProperty: checkAutoAccessor,

			Property(node) {
				if (node.computed) return;
				const modifiers = new Set([MODIFIERS.public]);
				if (node.kind === 'get' || node.kind === 'set') {
					handleMember(
						validators.classicAccessor,
						node,
						modifiers,
					);
					return;
				}
				if (FUNCTION_VALUE_TYPES.has(node.value.type)) {
					if (isAsyncMember(node))
						modifiers.add(MODIFIERS.async);
					handleMember(
						validators.objectLiteralMethod,
						node,
						modifiers,
					);
					return;
				}
				if (node.parent.type === 'ObjectPattern') return;
				handleMember(
					validators.objectLiteralProperty,
					node,
					modifiers,
				);
			},

			TSMethodSignature(node) {
				if (node.computed) return;
				handleMember(
					validators.typeMethod,
					node,
					new Set([MODIFIERS.public]),
				);
			},
			TSPropertySignature(node) {
				if (node.computed) return;
				const modifiers = new Set([MODIFIERS.public]);
				if (
					node.typeAnnotation?.typeAnnotation.type ===
					'TSFunctionType'
				) {
					handleMember(validators.typeMethod, node, modifiers);
					return;
				}
				if (node.readonly) modifiers.add(MODIFIERS.readonly);
				handleMember(validators.typeProperty, node, modifiers);
			},

			TSParameterProperty(node) {
				const modifiers = getMemberModifiers(node);
				getIdentifiersFromPattern(node.parameter).forEach((id) => {
					validators.parameterProperty(id, modifiers);
				});
			},

			ClassDeclaration: checkClass,
			ClassExpression: checkClass,

			TSEnumDeclaration(node) {
				checkTypeLikeDeclaration(
					validators.enum,
					node,
					sourceCode.getScope(node).upper,
				);
			},
			TSEnumMember(node) {
				const modifiers = new Set();
				if (requiresQuoting(node.id)) {
					modifiers.add(MODIFIERS.requiresQuotes);
				}
				validators.enumMember(node.id, modifiers);
			},
			TSInterfaceDeclaration(node) {
				checkTypeLikeDeclaration(
					validators.interface,
					node,
					sourceCode.getScope(node),
				);
			},
			TSTypeAliasDeclaration(node) {
				checkTypeLikeDeclaration(
					validators.typeAlias,
					node,
					sourceCode.getScope(node),
				);
			},
			TSTypeParameter(node) {
				if (node.parent.type !== 'TSTypeParameterDeclaration')
					return;
				validators.typeParameter(node.name, new Set());
			},
		};
	},
};

export default namingConvention;
