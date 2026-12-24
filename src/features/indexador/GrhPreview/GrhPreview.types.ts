import type { GraficosIndice, GrhId } from '@Types/indices';

export type GrhPreviewProps = {
	grhIds: ReadonlyArray<GrhId>;
	directional: boolean;
	graficosOverride?: GraficosIndice;
};
