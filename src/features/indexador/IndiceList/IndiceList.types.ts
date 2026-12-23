import type { IndiceName } from '@Constants/indices';
import type { IndiceSelection } from '@Features/indexador/_hooks/useIndiceSelection';

export type IndiceListHandle = {
	scrollToId: (id: number) => void;
};

export type IndiceListProps = {
	name: IndiceName;
	selectedId: number | null;
	onSelect: (selection: IndiceSelection) => void;
	onEdit?: (selection: IndiceSelection) => void;
	ref?: React.Ref<IndiceListHandle>;
};

export type IndiceRowProps = {
	label: string;
	selected: boolean;
	onSelect: () => void;
	onEdit?: () => void;
	editLabel: string;
};
