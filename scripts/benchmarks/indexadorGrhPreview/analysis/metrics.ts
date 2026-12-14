export const NOISY_METRICS = [
	'totalClickToPixelsMs',
	'inputDelayMs',
	'handlerMs',
	'commitMs',
	'waitedOnDecodeMs',
	'texturesReadyMs',
	'spinnerVisibleMs',
	'revealWaitMs',
	'firstDrawCostMs',
	'drawToPaintMs',
	'eventDurationMs',
	'longFrames',
	'longFrameBlockingMs',
	'drawCalls',
	'scriptMs',
	'layoutMs',
	'styleMs',
	'taskMs',
	'layoutCount',
	'styleCount',
	'rendererCpuMs',
	'gpuCpuMs',
	'heapUsedMb',
	'heapDeltaMb',
	'domNodesDelta',
	'listenersDelta',
	'rendererPrivateDeltaMb',
	'gpuPrivateDeltaMb',
	'gpuMemoryDeltaMb',
] as const;

export const EXACT_METRICS = [
	'spinnerShown',
	'reactCommits',
	'idbReads',
	'idbBytes',
	'decodes',
	'decodedBytes',
	'pendingAnimationFrames',
	'canvasCount',
] as const;

export const PRELOAD_METRICS = [
	'idbMs',
	'decodeMs',
	'startAfterMountMs',
	'doneAfterMountMs',
] as const;

export const HEADLINE_METRIC = 'totalClickToPixelsMs';
