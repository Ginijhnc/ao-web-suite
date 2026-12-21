import type { IndiceName } from '@Constants/indices';

export type IndexadorSearchBarProps = {
	query: string;
	onQueryChange: (query: string) => void;
	scope: IndiceName;
	onScopeChange: (scope: IndiceName) => void;
	notFound: boolean;
	onSubmit: () => void;
};
