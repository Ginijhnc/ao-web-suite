import indexadorImg from '@Assets/images/pages/indexador.png';
import mapeadorImg from '@Assets/images/pages/mapeador.png';
import { ROUTES } from '@Constants/routes';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { Card, CardTitle } from './Card';

type MemoryRouter = ReturnType<typeof createMemoryRouter>;

const renderOnOverview = (card: React.ReactElement): MemoryRouter => {
	const router = createMemoryRouter(
		[
			{ path: ROUTES.OVERVIEW, element: card },
			{
				path: ROUTES.INDEXADOR,
				element: <p>Página del Indexador</p>,
			},
		],
		{ initialEntries: [ROUTES.OVERVIEW] },
	);
	render(<RouterProvider router={router} />);
	return router;
};

describe('Card', () => {
	it('navigates to its route when clicked', async () => {
		const user = userEvent.setup();
		renderOnOverview(
			<Card image={indexadorImg} route={ROUTES.INDEXADOR}>
				<CardTitle>Indexador</CardTitle>
			</Card>,
		);

		await user.click(screen.getByRole('link', { name: /Indexador/ }));

		expect(
			await screen.findByText('Página del Indexador'),
		).toBeInTheDocument();
	});

	it('can be reached with Tab and opened with Enter', async () => {
		const user = userEvent.setup();
		renderOnOverview(
			<Card image={indexadorImg} route={ROUTES.INDEXADOR}>
				<CardTitle>Indexador</CardTitle>
			</Card>,
		);

		await user.tab();
		expect(
			screen.getByRole('link', { name: /Indexador/ }),
		).toHaveFocus();

		await user.keyboard('{Enter}');

		expect(
			await screen.findByText('Página del Indexador'),
		).toBeInTheDocument();
	});

	it('stays on the current page when clicked without a route', async () => {
		const user = userEvent.setup();
		const router = renderOnOverview(
			<Card image={mapeadorImg} route={null}>
				<CardTitle>Mapeador</CardTitle>
			</Card>,
		);

		expect(screen.queryByRole('link')).not.toBeInTheDocument();

		await user.click(screen.getByText('Mapeador'));

		expect(router.state.location.pathname).toBe(ROUTES.OVERVIEW);
	});
});
