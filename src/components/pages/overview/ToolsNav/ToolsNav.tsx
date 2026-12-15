import dateadorImg from '@Assets/images/pages/dateador.png';
import indexadorImg from '@Assets/images/pages/indexador.png';
import mapeadorImg from '@Assets/images/pages/mapeador.png';
import { Card, CardTitle } from '@Components/shared/Card';
import { ROUTES } from '@Constants/routes';
import { gridStyle } from './ToolsNav.styles';
import type { Tool } from './ToolsNav.types';

const TOOLS: ReadonlyArray<Tool> = [
	{ title: 'Indexador', route: ROUTES.INDEXADOR, image: indexadorImg },
	{ title: 'Dateador', route: ROUTES.DATEADOR, image: dateadorImg },
	{ title: 'Mapeador', route: null, image: mapeadorImg },
];

export const ToolsNav = (): React.ReactElement => {
	return (
		<div className={gridStyle}>
			{TOOLS.map((tool) => {
				return (
					<Card
						key={tool.title}
						image={tool.image}
						route={tool.route}
					>
						<CardTitle>{tool.title}</CardTitle>
					</Card>
				);
			})}
		</div>
	);
};
