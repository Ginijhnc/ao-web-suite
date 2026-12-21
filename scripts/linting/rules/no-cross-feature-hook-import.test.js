import { RuleTester } from 'oxlint/plugins-dev';
import rule from './no-cross-feature-hook-import.js';

const tester = new RuleTester({
	languageOptions: {
		ecmaVersion: 'latest',
		sourceType: 'module',
	},
});

const indexadorLayout =
	'/repo/src/features/indexador/IndexadorLayout/IndexadorLayout.tsx';
const homeUploaders =
	'/repo/src/features/home/HomeUploaders/HomeUploaders.tsx';

const crossFeatureError = (hookName, ownerFeature) => {
	return [
		{
			messageId: 'crossFeatureHookImport',
			data: { hookName, ownerFeature },
		},
	];
};

tester.run('no-cross-feature-hook-import', rule, {
	valid: [
		// Same feature through the alias
		{
			code: `import { useIndexadorSearch } from '@Features/indexador/_hooks/useIndexadorSearch'`,
			filename: indexadorLayout,
		},
		// Same feature through a relative path
		{
			code: `import { useIndexadorSearch } from '../_hooks/useIndexadorSearch'`,
			filename: indexadorLayout,
		},
		// Hook test file inside the same _hooks folder
		{
			code: `import { useFileUploader } from './useFileUploader'`,
			filename:
				'/repo/src/features/home/_hooks/useFileUploader.test.ts',
		},
		// Same feature type-only import
		{
			code: `import type { PendingUpload } from '@Features/home/_hooks/useFileUploader'`,
			filename: homeUploaders,
			languageOptions: { parserOptions: { lang: 'ts' } },
		},
		// Windows paths are normalized before matching
		{
			code: `import { useFileUploader } from '@Features/home/_hooks/useFileUploader'`,
			filename:
				'D:\\repo\\src\\features\\home\\HomeUploaders\\HomeUploaders.tsx',
		},
		// Global hooks are usable from any feature
		{
			code: `import { useDebounce } from '@Hooks/useDebounce'`,
			filename: indexadorLayout,
		},
		// Other feature components are not hooks
		{
			code: `import { IndexadorLayout } from '@Features/indexador/IndexadorLayout'`,
			filename: '/repo/src/pages/IndexadorPage.tsx',
		},
		// Unrelated package is fine
		{
			code: `import { useState } from 'react'`,
			filename: indexadorLayout,
		},
	],
	invalid: [
		// Another feature's hook through the alias
		{
			code: `import { useFileUploader } from '@Features/home/_hooks/useFileUploader'`,
			filename: indexadorLayout,
			errors: crossFeatureError('useFileUploader', 'home'),
		},
		// Another feature's hook through a relative path
		{
			code: `import { useFileUploader } from '../../home/_hooks/useFileUploader'`,
			filename: indexadorLayout,
			errors: crossFeatureError('useFileUploader', 'home'),
		},
		// Type-only imports are not exempt
		{
			code: `import type { IndiceSelection } from '@Features/indexador/_hooks/useIndiceSelection'`,
			filename: homeUploaders,
			languageOptions: { parserOptions: { lang: 'ts' } },
			errors: crossFeatureError('useIndiceSelection', 'indexador'),
		},
		// Explicit file extension is stripped from the hook name
		{
			code: `import { useFileUploader } from '@Features/home/_hooks/useFileUploader.ts'`,
			filename: indexadorLayout,
			errors: crossFeatureError('useFileUploader', 'home'),
		},
		// Named re-export
		{
			code: `export { useFileUploader } from '@Features/home/_hooks/useFileUploader'`,
			filename: indexadorLayout,
			errors: crossFeatureError('useFileUploader', 'home'),
		},
		// Star re-export
		{
			code: `export * from '@Features/home/_hooks/useFileUploader'`,
			filename: indexadorLayout,
			errors: crossFeatureError('useFileUploader', 'home'),
		},
		// Dynamic import
		{
			code: `const hookModule = import('@Features/home/_hooks/useFileUploader')`,
			filename: indexadorLayout,
			errors: crossFeatureError('useFileUploader', 'home'),
		},
		// Global hooks cannot depend on a feature hook
		{
			code: `import { useFileUploader } from '@Features/home/_hooks/useFileUploader'`,
			filename: '/repo/src/hooks/useSomething.ts',
			errors: crossFeatureError('useFileUploader', 'home'),
		},
		// Route files outside the feature folder cannot use feature hooks
		{
			code: `import { useIndexadorSearch } from '@Features/indexador/_hooks/useIndexadorSearch'`,
			filename: '/repo/src/pages/IndexadorPage.tsx',
			errors: crossFeatureError('useIndexadorSearch', 'indexador'),
		},
		// Windows importer from another feature
		{
			code: `import { useFileUploader } from '@Features/home/_hooks/useFileUploader'`,
			filename:
				'D:\\repo\\src\\features\\indexador\\IndexadorLayout\\IndexadorLayout.tsx',
			errors: crossFeatureError('useFileUploader', 'home'),
		},
	],
});
