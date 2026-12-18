import { Card, CardSubtitle, CardTitle } from '@Components/shared/Card';
import { TUTORIALS } from '@Constants/tutorials';
import { useMountEffect } from '@Hooks/useMountEffect';
import { prefetchTutorials, runOnIdle } from '@Utils/prefetcher';
import { layoutStyle } from './TutorialPageLayout.styles';

export const TutorialPageLayout = (): React.ReactElement => {
	useMountEffect(() => {
		return runOnIdle(prefetchTutorials, 2000);
	});

	return (
		<div className={layoutStyle}>
			{TUTORIALS.map((tutorial) => {
				return (
					<Card
						key={tutorial.title}
						image={tutorial.image}
						route={tutorial.route}
					>
						<CardTitle>{tutorial.title}</CardTitle>
						<CardSubtitle>{tutorial.subtitle}</CardSubtitle>
					</Card>
				);
			})}
		</div>
	);
};
