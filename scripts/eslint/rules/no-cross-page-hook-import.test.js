import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import rule from './no-cross-page-hook-import.js';

const tester = new RuleTester({
	languageOptions: {
		ecmaVersion: 'latest',
		sourceType: 'module',
	},
});

const indexadorLayout =
	'/repo/src/components/pages/indexador/IndexadorLayout/IndexadorLayout.tsx';
const homeUploaders =
	'/repo/src/components/pages/home/HomeUploaders/HomeUploaders.tsx';

const crossPageError = (hookName, ownerPage) => {
	return [
		{
			messageId: 'crossPageHookImport',
			data: { hookName, ownerPage },
		},
	];
};

tester.run('no-cross-page-hook-import', rule, {
	valid: [
		// Same page through the alias
		{
			code: `import { useIndexadorSearch } from '@Components/pages/indexador/_hooks/useIndexadorSearch'`,
			filename: indexadorLayout,
		},
		// Same page through a relative path
		{
			code: `import { useIndexadorSearch } from '../_hooks/useIndexadorSearch'`,
			filename: indexadorLayout,
		},
		// Hook test file inside the same _hooks folder
		{
			code: `import { useFileUploader } from './useFileUploader'`,
			filename:
				'/repo/src/components/pages/home/_hooks/useFileUploader.test.ts',
		},
		// Same page type-only import
		{
			code: `import type { PendingUpload } from '@Components/pages/home/_hooks/useFileUploader'`,
			filename: homeUploaders,
			languageOptions: { parser: tsParser },
		},
		// Windows paths are normalized before matching
		{
			code: `import { useFileUploader } from '@Components/pages/home/_hooks/useFileUploader'`,
			filename:
				'D:\\repo\\src\\components\\pages\\home\\HomeUploaders\\HomeUploaders.tsx',
		},
		// Global hooks are usable from any page
		{
			code: `import { useDebounce } from '@Hooks/useDebounce'`,
			filename: indexadorLayout,
		},
		// Other page components are not hooks
		{
			code: `import { IndexadorLayout } from '@Components/pages/indexador/IndexadorLayout'`,
			filename: '/repo/src/pages/IndexadorPage.tsx',
		},
		// Unrelated package is fine
		{
			code: `import { useState } from 'react'`,
			filename: indexadorLayout,
		},
	],
	invalid: [
		// Another page's hook through the alias
		{
			code: `import { useFileUploader } from '@Components/pages/home/_hooks/useFileUploader'`,
			filename: indexadorLayout,
			errors: crossPageError('useFileUploader', 'home'),
		},
		// Another page's hook through a relative path
		{
			code: `import { useFileUploader } from '../../home/_hooks/useFileUploader'`,
			filename: indexadorLayout,
			errors: crossPageError('useFileUploader', 'home'),
		},
		// Type-only imports are not exempt
		{
			code: `import type { IndiceSelection } from '@Components/pages/indexador/_hooks/useIndiceSelection'`,
			filename: homeUploaders,
			languageOptions: { parser: tsParser },
			errors: crossPageError('useIndiceSelection', 'indexador'),
		},
		// Explicit file extension is stripped from the hook name
		{
			code: `import { useFileUploader } from '@Components/pages/home/_hooks/useFileUploader.ts'`,
			filename: indexadorLayout,
			errors: crossPageError('useFileUploader', 'home'),
		},
		// Named re-export
		{
			code: `export { useFileUploader } from '@Components/pages/home/_hooks/useFileUploader'`,
			filename: indexadorLayout,
			errors: crossPageError('useFileUploader', 'home'),
		},
		// Star re-export
		{
			code: `export * from '@Components/pages/home/_hooks/useFileUploader'`,
			filename: indexadorLayout,
			errors: crossPageError('useFileUploader', 'home'),
		},
		// Dynamic import
		{
			code: `const hookModule = import('@Components/pages/home/_hooks/useFileUploader')`,
			filename: indexadorLayout,
			errors: crossPageError('useFileUploader', 'home'),
		},
		// Global hooks cannot depend on a page hook
		{
			code: `import { useFileUploader } from '@Components/pages/home/_hooks/useFileUploader'`,
			filename: '/repo/src/hooks/useSomething.ts',
			errors: crossPageError('useFileUploader', 'home'),
		},
		// Route files outside the page folder cannot use page hooks
		{
			code: `import { useIndexadorSearch } from '@Components/pages/indexador/_hooks/useIndexadorSearch'`,
			filename: '/repo/src/pages/IndexadorPage.tsx',
			errors: crossPageError('useIndexadorSearch', 'indexador'),
		},
		// Windows importer from another page
		{
			code: `import { useFileUploader } from '@Components/pages/home/_hooks/useFileUploader'`,
			filename:
				'D:\\repo\\src\\components\\pages\\indexador\\IndexadorLayout\\IndexadorLayout.tsx',
			errors: crossPageError('useFileUploader', 'home'),
		},
	],
});
