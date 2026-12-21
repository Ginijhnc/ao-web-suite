import fireImg from '@Assets/images/sprites/fire.png';
import flowerImg from '@Assets/images/sprites/flower.png';
import goblinImg from '@Assets/images/sprites/goblin.png';
import headImg from '@Assets/images/sprites/head.png';
import helmetImg from '@Assets/images/sprites/helmet.png';
import shieldImg from '@Assets/images/sprites/shield.png';
import swordImg from '@Assets/images/sprites/sword.png';
import { INDICES_NAMES, type IndiceName } from '@Constants/indices';
import { iconStyle } from './IndiceIcon.styles';
import type { IndiceIconProps } from './IndiceIcon.types';

const INDICE_ICONS = {
	[INDICES_NAMES.ARMAS]: swordImg,
	[INDICES_NAMES.CABEZAS]: headImg,
	[INDICES_NAMES.CASCOS]: helmetImg,
	[INDICES_NAMES.CUERPOS]: goblinImg,
	[INDICES_NAMES.ESCUDOS]: shieldImg,
	[INDICES_NAMES.FXS]: fireImg,
	[INDICES_NAMES.GRAFICOS]: flowerImg,
} as const satisfies Record<IndiceName, string>;

export const IndiceIcon = ({
	name,
}: IndiceIconProps): React.ReactElement => {
	return <img src={INDICE_ICONS[name]} alt="" className={iconStyle} />;
};
