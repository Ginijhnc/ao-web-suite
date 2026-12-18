import { Text } from '@Components/shared/Text';
import { cx } from '@emotion/css';
import {
	articleStyle,
	codeBlockStyle,
	headingStyle,
	imageStyle,
	inlineCodeStyle,
	linkStyle,
	paragraphStyle,
	strongStyle,
	tableCellStyle,
	tableHeaderCellStyle,
	tableStyle,
	tableWrapperStyle,
	titleStyle,
} from './TutorialArticle.styles';
import type { TutorialArticleProps } from './TutorialArticle.types';

const externalLinkPattern = /^https?:\/\//;

const components = {
	h1: (props: React.ComponentProps<'h1'>) => {
		return <h1 {...props} className={titleStyle} />;
	},
	h2: (props: React.ComponentProps<'h2'>) => {
		return <h2 {...props} className={headingStyle} />;
	},
	p: (props: React.ComponentPropsWithoutRef<'p'>) => {
		return (
			<Text
				renderAs="p"
				variant="body"
				{...props}
				className={paragraphStyle}
			/>
		);
	},
	strong: (props: React.ComponentProps<'strong'>) => {
		return <strong {...props} className={strongStyle} />;
	},
	a: (props: React.ComponentProps<'a'>) => {
		if (!props.href || !externalLinkPattern.test(props.href)) {
			return <a {...props} className={linkStyle} />;
		}
		return (
			<a
				{...props}
				className={linkStyle}
				target="_blank"
				rel="noopener noreferrer"
			/>
		);
	},
	code: (props: React.ComponentProps<'code'>) => {
		return (
			<code
				{...props}
				className={cx(inlineCodeStyle, props.className)}
			/>
		);
	},
	pre: (props: React.ComponentPropsWithoutRef<'pre'>) => {
		return (
			<Text
				renderAs="pre"
				size="sm"
				{...props}
				className={codeBlockStyle}
			/>
		);
	},
	table: (props: React.ComponentProps<'table'>) => {
		return (
			<div className={tableWrapperStyle}>
				<table {...props} className={tableStyle} />
			</div>
		);
	},
	th: (props: React.ComponentProps<'th'>) => {
		return <th {...props} className={tableHeaderCellStyle} />;
	},
	td: (props: React.ComponentProps<'td'>) => {
		return <td {...props} className={tableCellStyle} />;
	},
	img: (props: React.ComponentProps<'img'>) => {
		return (
			<img
				{...props}
				className={imageStyle}
				loading="lazy"
				decoding="async"
			/>
		);
	},
};

export const TutorialArticle = ({
	content,
}: TutorialArticleProps): React.ReactElement => {
	const Content = content;

	return (
		<article className={articleStyle}>
			<Content components={components} />
		</article>
	);
};
