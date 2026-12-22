import { useImperativeHandle } from 'react';
import type { IndiceName } from '@Constants/indices';
import type { IndiceListHandle } from '@Features/indexador/IndiceList/IndiceList.types';
import type { IndiceEntry } from '@Helpers/indices';
import type { useVirtualList } from '@Hooks/useVirtualList';
import type { IndiceSelection } from './useIndiceSelection';

type UseIndiceListNavigationOptions = {
	name: IndiceName;
	entries: ReadonlyArray<IndiceEntry>;
	selectedId: number | null;
	onSelect: (selection: IndiceSelection) => void;
	ref: React.Ref<IndiceListHandle> | undefined;
	virtualList: Pick<
		ReturnType<typeof useVirtualList>,
		'viewportRef' | 'scrollIndexIntoView' | 'centerIndex'
	>;
};

/**
 * Handles row selection for an índice list: clicks, ArrowUp and
 * ArrowDown, and the imperative scrollToId jump used by the search bar.
 */
export const useIndiceListNavigation = ({
	name,
	entries,
	selectedId,
	onSelect,
	ref,
	virtualList,
}: UseIndiceListNavigationOptions) => {
	const { viewportRef, scrollIndexIntoView, centerIndex } = virtualList;

	const selectAt = (index: number) => {
		const entry = entries[index];
		if (!entry) {
			return;
		}
		onSelect({ indice: name, id: entry.id });
		scrollIndexIntoView(index);
	};

	useImperativeHandle(ref, () => {
		return {
			scrollToId: (id: number) => {
				const index = entries.findIndex((entry) => {
					return entry.id === id;
				});
				if (index === -1) {
					return;
				}
				centerIndex(index);
			},
		};
	});

	const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
		if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
			return;
		}
		event.preventDefault();
		event.currentTarget.focus({ preventScroll: true });
		const current = entries.findIndex((entry) => {
			return entry.id === selectedId;
		});
		if (event.key === 'ArrowUp' && current === 0) {
			return;
		}
		selectAt(
			event.key === 'ArrowDown'
				? current + 1
				: Math.max(0, current - 1),
		);
	};

	const selectEntry = (id: number) => {
		onSelect({ indice: name, id });
		viewportRef.current?.focus({ preventScroll: true });
	};

	return { handleKeyDown, selectEntry };
};
