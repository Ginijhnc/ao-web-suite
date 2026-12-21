import { getDatsActions } from '@Stores/datsStore';
import { getGraphicsActions } from '@Stores/graphicsStore';
import { getIndicesActions } from '@Stores/indicesStore';
import {
	act,
	fireEvent,
	render,
	screen,
	within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DemoUploadFab } from './DemoUploadFab';

vi.mock('@Hooks/useHydrateStores', () => {
	return {
		useHydrated: () => {
			return true;
		},
	};
});

const TOOLTIP_WAIT_MS = 600;

const getFab = (): HTMLElement => {
	return screen.getByRole('button', { name: 'Probar demo' });
};

const getLabel = (): HTMLElement => {
	return within(getFab()).getByText('Probar demo');
};

const collapseLabel = (): void => {
	fireEvent.animationEnd(getLabel());
};

const waitForTooltipDelay = async (): Promise<void> => {
	await act(async () => {
		await new Promise((resolve) => {
			setTimeout(resolve, TOOLTIP_WAIT_MS);
		});
	});
};

beforeEach(() => {
	act(() => {
		getGraphicsActions().clear();
		getDatsActions().clear();
		getIndicesActions().clear();
	});
});

describe('DemoUploadFab', () => {
	it('shows the label when first mounted', () => {
		render(<DemoUploadFab />);

		expect(getLabel()).toBeVisible();
	});

	it('hides the label once the collapse animation ends', () => {
		render(<DemoUploadFab />);

		collapseLabel();

		expect(getLabel()).not.toBeVisible();
	});

	it('shows the label again after being unmounted and mounted', () => {
		const { unmount } = render(<DemoUploadFab />);
		collapseLabel();
		unmount();

		render(<DemoUploadFab />);

		expect(getLabel()).toBeVisible();
	});

	it('does not show the tooltip while the label is expanded', async () => {
		const user = userEvent.setup();
		render(<DemoUploadFab />);

		await user.hover(getFab());
		await waitForTooltipDelay();

		expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
	});

	it('shows the tooltip once the label has collapsed', async () => {
		const user = userEvent.setup();
		render(<DemoUploadFab />);
		collapseLabel();

		await user.hover(getFab());

		expect(
			await screen.findByRole(
				'tooltip',
				{},
				{ timeout: TOOLTIP_WAIT_MS * 2 },
			),
		).toHaveTextContent('Probar demo');
	});

	it('shows the tooltip without a new hover when the label collapses under the pointer', async () => {
		const user = userEvent.setup();
		render(<DemoUploadFab />);

		await user.hover(getFab());
		await waitForTooltipDelay();
		collapseLabel();

		expect(
			await screen.findByRole(
				'tooltip',
				{},
				{ timeout: TOOLTIP_WAIT_MS },
			),
		).toHaveTextContent('Probar demo');
	});
});
