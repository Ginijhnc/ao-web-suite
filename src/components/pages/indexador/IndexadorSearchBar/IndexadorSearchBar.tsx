import { SearchField } from '@Components/shared/SearchField';
import { Select } from '@Components/shared/Select';
import {
	SEARCH_NOT_FOUND_MESSAGE,
	SIDE_INDICES_ORDER,
	getIndiceListTitle,
} from '@Constants/indexador';
import { INDICES_NAMES, type IndiceName } from '@Constants/indices';
import { IndiceIcon } from '../IndiceIcon';
import { barStyle, fieldStyle } from './IndexadorSearchBar.styles';
import type { IndexadorSearchBarProps } from './IndexadorSearchBar.types';

const SEARCH_SCOPES = [
	INDICES_NAMES.GRAFICOS,
	...SIDE_INDICES_ORDER,
] as const satisfies ReadonlyArray<IndiceName>;

const SCOPE_OPTIONS = SEARCH_SCOPES.map((name) => {
	return {
		value: name,
		label: getIndiceListTitle(name),
		icon: <IndiceIcon name={name} />,
	};
});

export const IndexadorSearchBar = ({
	query,
	onQueryChange,
	scope,
	onScopeChange,
	notFound,
	onSubmit,
}: IndexadorSearchBarProps): React.ReactElement => {
	return (
		<search className={barStyle}>
			<SearchField
				className={fieldStyle}
				label="Buscar por ID"
				inputMode="numeric"
				value={query}
				error={notFound ? SEARCH_NOT_FOUND_MESSAGE : undefined}
				onChange={(value) => {
					onQueryChange(value.replace(/\D/g, ''));
				}}
				onKeyDown={(event) => {
					if (event.key !== 'Enter') {
						return;
					}
					onSubmit();
				}}
			/>
			<Select
				className={fieldStyle}
				label="Índice a buscar"
				value={scope}
				options={SCOPE_OPTIONS}
				onChange={onScopeChange}
			/>
		</search>
	);
};
