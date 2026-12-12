import { useRef, useState } from 'react';
import type { IndiceListHandle } from '@Components/pages/indexador/IndiceList';
import { SEARCH_DEBOUNCE_MS } from '@Constants/indexador';
import { INDICES_NAMES, type IndiceName } from '@Constants/indices';
import { useMountEffect } from '@Hooks/useMountEffect';
import { useIndices } from '@Stores/indicesStore';
import type { IndiceSelection } from './useIndiceSelection';

export const useIndexadorSearch = (
	onMatch: (selection: IndiceSelection) => void,
) => {
	const indices = useIndices();
	const [query, setQuery] = useState('');
	const [scope, setScope] = useState<IndiceName>(INDICES_NAMES.GRAFICOS);
	const [notFound, setNotFound] = useState(false);
	const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const listsRef = useRef(new Map<IndiceName, IndiceListHandle>());

	const cancelPendingJump = (): void => {
		if (timerRef.current === null) {
			return;
		}
		clearTimeout(timerRef.current);
		timerRef.current = null;
	};

	useMountEffect(() => {
		return cancelPendingJump;
	});

	const jumpTo = (nextQuery: string, nextScope: IndiceName): void => {
		cancelPendingJump();
		if (nextQuery === '') {
			setNotFound(false);
			return;
		}
		const id = Number(nextQuery);
		const exists = indices.get(nextScope)?.entries.some((entry) => {
			return entry.id === id;
		});
		setNotFound(!exists);
		if (!exists) {
			return;
		}
		onMatch({ indice: nextScope, id });
		listsRef.current.get(nextScope)?.scrollToId(id);
	};

	const handleQueryChange = (next: string): void => {
		setQuery(next);
		setNotFound(false);
		cancelPendingJump();
		if (next === '') {
			return;
		}
		timerRef.current = setTimeout(() => {
			jumpTo(next, scope);
		}, SEARCH_DEBOUNCE_MS);
	};

	const handleScopeChange = (next: IndiceName): void => {
		setScope(next);
		jumpTo(query, next);
	};

	const handleSubmit = (): void => {
		jumpTo(query, scope);
	};

	const registerList = (name: IndiceName) => {
		return (handle: IndiceListHandle | null) => {
			if (!handle) {
				return;
			}
			listsRef.current.set(name, handle);
			return () => {
				listsRef.current.delete(name);
			};
		};
	};

	return {
		query,
		scope,
		notFound,
		handleQueryChange,
		handleScopeChange,
		handleSubmit,
		registerList,
	};
};
