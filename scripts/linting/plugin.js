import commentConventions from './rules/comment-conventions.js';
import namingConvention from './rules/naming-convention.js';
import noAiIsms from './rules/no-ai-isms.js';
import noCrossFeatureHookImport from './rules/no-cross-feature-hook-import.js';
import noDeepSharedImport from './rules/no-deep-shared-import.js';
import noDefaultExportComponent from './rules/no-default-export-component.js';
import noDirectEnvAccess from './rules/no-direct-env-access.js';
import noHardcodedThemeColors from './rules/no-hardcoded-theme-colors.js';
import noRestrictedSyntax from './rules/no-restricted-syntax.js';
import preferCxClassnames from './rules/prefer-cx-classnames.js';
import requireJsdocInHelpers from './rules/require-jsdoc-in-helpers.js';
import requireProcessCwdFixtures from './rules/require-process-cwd-fixtures.js';
import requireUseDisclosureDestructuring from './rules/require-use-disclosure-destructuring.js';
import spacedComment from './rules/spaced-comment.js';

const localPlugin = {
	meta: { name: 'local' },
	rules: {
		'comment-conventions': commentConventions,
		'naming-convention': namingConvention,
		'no-ai-isms': noAiIsms,
		'no-cross-feature-hook-import': noCrossFeatureHookImport,
		'no-deep-shared-import': noDeepSharedImport,
		'no-default-export-component': noDefaultExportComponent,
		'no-direct-env-access': noDirectEnvAccess,
		'no-hardcoded-theme-colors': noHardcodedThemeColors,
		'no-restricted-syntax': noRestrictedSyntax,
		'prefer-cx-classnames': preferCxClassnames,
		'require-jsdoc-in-helpers': requireJsdocInHelpers,
		'require-process-cwd-fixtures': requireProcessCwdFixtures,
		'require-use-disclosure-destructuring':
			requireUseDisclosureDestructuring,
		'spaced-comment': spacedComment,
	},
};

export default localPlugin;
