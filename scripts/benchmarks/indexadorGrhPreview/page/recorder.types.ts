export type TextureLoad = {
	atlas: string;
	bytes: number;
	idbStart: number;
	idbEnd: number | null;
	decodeStart: number | null;
	decodeEnd: number | null;
	width: number;
	height: number;
	failed: boolean;
};

export type CanvasFirstDraw = {
	label: string;
	drawStart: number;
	drawEnd: number;
};

export type LongFrame = {
	start: number;
	duration: number;
	blockingDuration: number;
	topScript: string;
};

export type EventTiming = {
	name: string;
	start: number;
	duration: number;
};

export type PreviewEventKind =
	| 'preview-mounted'
	| 'spinner-on'
	| 'spinner-visible'
	| 'spinner-off';

export type PreviewEvent = {
	kind: PreviewEventKind;
	at: number;
};

export type ArmedClick = {
	expectedLabels: ReadonlyArray<string>;
	drawnLabels: Array<string>;
	t0: number | null;
	handlerStart: number | null;
	handlerEnd: number | null;
	paintAt: number | null;
};

export type RecorderSnapshot = {
	now: number;
	textureLoads: Array<TextureLoad>;
	firstDraws: Array<CanvasFirstDraw>;
	commits: Array<number>;
	longFrames: Array<LongFrame>;
	eventTimings: Array<EventTiming>;
	previewEvents: Array<PreviewEvent>;
	click: ArmedClick | null;
	drawCalls: number;
	hiddenMs: number;
	pendingAnimationFrames: number;
};

export type AutoClickTarget = {
	listTitle: string;
	rowPattern: string;
	scrollTop: number;
};

export type BenchRecorder = {
	armClick: (expectedLabels: ReadonlyArray<string>) => void;
	armAutoClick: (
		expectedLabels: ReadonlyArray<string>,
		target: AutoClickTarget,
	) => void;
	snapshot: (since: number) => RecorderSnapshot;
};

declare global {
	interface Window {
		benchRecorder?: BenchRecorder;
	}
}
