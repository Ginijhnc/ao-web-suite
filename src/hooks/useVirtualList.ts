import { useRef, useState } from 'react';

type UseVirtualListOptions = {
	count: number;
	rowHeight: number;
	overscan: number;
	maxVisibleRows: number;
};

/**
 * Windows a fixed row height list so only the rows near the viewport
 * are mounted, padded by the overscan so fast scrolls never show blank
 * rows.
 */
export const useVirtualList = ({
	count,
	rowHeight,
	overscan,
	maxVisibleRows,
}: UseVirtualListOptions) => {
	const viewportRef = useRef<HTMLDivElement | null>(null);
	const [firstRow, setFirstRow] = useState(0);

	const start = Math.max(0, firstRow - overscan);
	const end = Math.min(count, firstRow + maxVisibleRows + overscan);

	const handleScroll = (event: React.UIEvent<HTMLDivElement>) => {
		const next = Math.floor(event.currentTarget.scrollTop / rowHeight);
		if (next !== firstRow) {
			setFirstRow(next);
		}
	};

	const scrollIndexIntoView = (index: number) => {
		const viewport = viewportRef.current;
		if (!viewport) {
			return;
		}
		const top = index * rowHeight;
		const bottom = top + rowHeight;
		if (top < viewport.scrollTop) {
			viewport.scrollTop = top;
			return;
		}
		if (bottom > viewport.scrollTop + viewport.clientHeight) {
			viewport.scrollTop = bottom - viewport.clientHeight;
		}
	};

	const centerIndex = (index: number) => {
		const viewport = viewportRef.current;
		if (!viewport) {
			return;
		}
		const centered =
			index * rowHeight - (viewport.clientHeight - rowHeight) / 2;
		const top = Math.max(0, centered);
		viewport.scrollTop = top;
		setFirstRow(Math.floor(top / rowHeight));
	};

	return {
		viewportRef,
		start,
		end,
		totalHeight: count * rowHeight,
		offsetTop: start * rowHeight,
		handleScroll,
		scrollIndexIntoView,
		centerIndex,
	};
};
