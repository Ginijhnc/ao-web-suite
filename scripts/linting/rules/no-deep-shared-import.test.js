import { RuleTester } from 'oxlint/plugins-dev';
import rule from './no-deep-shared-import.js';

const tester = new RuleTester({
	languageOptions: {
		ecmaVersion: 'latest',
		sourceType: 'module',
	},
});

tester.run('no-deep-shared-import', rule, {
	valid: [
		// Barrel import is fine
		{
			code: `import { Button } from '@Components/Button'`,
		},
		// Deep import into a different segment name is fine (Button/ButtonIcon)
		{
			code: `import { ButtonIcon } from '@Components/Button/ButtonIcon'`,
		},
		// Feature import is fine
		{
			code: `import { LogsTable } from '@Features/logs/LogsTable/LogsTable'`,
		},
		// Unrelated package is fine
		{
			code: `import { useState } from 'react'`,
		},
	],
	invalid: [
		// Repeating the segment name is the pattern that bypasses the barrel
		{
			code: `import { Button } from '@Components/Button/Button'`,
			errors: [
				{
					messageId: 'deepSharedImport',
					data: {
						source: '@Components/Button/Button',
						fix: '@Components/Button',
					},
				},
			],
		},
		{
			code: `import { StatusMessage } from '@Components/StatusMessage/StatusMessage'`,
			errors: [
				{
					messageId: 'deepSharedImport',
					data: {
						source: '@Components/StatusMessage/StatusMessage',
						fix: '@Components/StatusMessage',
					},
				},
			],
		},
	],
});
