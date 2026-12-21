import type { RouteValue } from '@Constants/routes';

export type CardRootProps = {
	image: string;
	route: RouteValue | null;
	className?: string;
	children: React.ReactNode;
};

export type CardTitleProps = React.HTMLAttributes<HTMLParagraphElement>;

export type CardSubtitleProps = React.HTMLAttributes<HTMLParagraphElement>;
