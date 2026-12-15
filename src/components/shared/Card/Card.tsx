import { ArrowForwardIcon } from '@Components/icons';
import { Text } from '@Components/shared/Text';
import { cx } from '@emotion/css';
import { isFirefox } from '@Utils/browser';
import { Link } from 'react-router';
import {
	cardArrowStyle,
	cardContentStyle,
	cardDisabledStyle,
	cardGradientStyle,
	cardImageStyle,
	cardLinkStyle,
	cardStyle,
	cardSubtitleStyle,
	cardSurfaceStyle,
	cardTextStyle,
} from './Card.styles';
import type {
	CardRootProps,
	CardSubtitleProps,
	CardTitleProps,
} from './Card.types';

const CardRoot = ({
	image,
	route,
	className,
	children,
}: CardRootProps) => {
	const content = (
		<>
			<img src={image} alt="" className={cardImageStyle} />
			<div className={cardGradientStyle} />
			<div className={cardContentStyle}>
				<div className={cardTextStyle}>{children}</div>
				<span className={cardArrowStyle}>
					<ArrowForwardIcon />
				</span>
			</div>
		</>
	);

	if (route === null) {
		return (
			<article
				aria-disabled="true"
				className={cx(cardStyle, cardDisabledStyle, className)}
			>
				<div className={cardSurfaceStyle}>{content}</div>
			</article>
		);
	}

	return (
		<article className={cx(cardStyle, className)}>
			<Link
				to={route}
				viewTransition={!isFirefox()}
				className={cardLinkStyle}
			>
				{content}
			</Link>
		</article>
	);
};

const CardTitle = (props: CardTitleProps) => {
	return <Text size="xl" weight="semiBold" {...props} />;
};

const CardSubtitle = ({ className, ...rest }: CardSubtitleProps) => {
	return (
		<Text
			size="sm"
			className={cx(cardSubtitleStyle, className)}
			{...rest}
		/>
	);
};

export { CardRoot as Card, CardSubtitle, CardTitle };
