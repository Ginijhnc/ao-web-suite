import type { CdpMetrics } from '../../shared/cdpMetrics';
import { round } from '../../shared/node/stats.ts';
import type {
	ProcessCpu,
	ProcessMemory,
} from '../../shared/processMonitor';
import type {
	BenchTarget,
	ClickRow,
	PreloadRow,
	PreloadState,
	ScenarioName,
} from '../benchmark.types';
import type {
	ArmedClick,
	LongFrame,
	PreviewEvent,
	PreviewEventKind,
	RecorderSnapshot,
	TextureLoad,
} from '../page/recorder.types';

const MB = 1024 * 1024;

export type ClickInput = {
	round: number;
	scenario: ScenarioName;
	target: BenchTarget;
	reset: number;
	repeat: number;
	before: RecorderSnapshot;
	after: RecorderSnapshot;
	metricsBefore: CdpMetrics;
	metricsAfter: CdpMetrics;
	cpuBefore: ProcessCpu;
	cpuAfter: ProcessCpu;
	memoryBefore: ProcessMemory | null;
	memoryAfter: ProcessMemory | null;
	canvasCount: number;
};

type ClickTimes = {
	t0: number;
	handlerStart: number;
	handlerEnd: number;
	paintAt: number;
};

const sum = (values: ReadonlyArray<number>): number => {
	return values.reduce((total, value) => {
		return total + value;
	}, 0);
};

const maxOf = (
	values: ReadonlyArray<number>,
	fallback: number,
): number => {
	return values.length > 0 ? Math.max(...values) : fallback;
};

const isBetween = (value: number, start: number, end: number): boolean => {
	return value >= start && value <= end;
};

const readClickTimes = (click: ArmedClick | null): ClickTimes => {
	if (!click || click.t0 === null || click.handlerStart === null) {
		throw new Error('The click never reached the page');
	}
	if (click.paintAt === null) {
		throw new Error('The preview was never painted');
	}
	return {
		t0: click.t0,
		handlerStart: click.handlerStart,
		handlerEnd: click.handlerEnd ?? click.handlerStart,
		paintAt: click.paintAt,
	};
};

const getTargetLoads = (input: ClickInput): Array<TextureLoad> => {
	return input.after.textureLoads.filter((load) => {
		return input.target.atlases.includes(load.atlas);
	});
};

const getPreloadState = (
	loads: ReadonlyArray<TextureLoad>,
	t0: number,
): PreloadState => {
	if (
		loads.some((load) => {
			return load.idbStart > t0;
		})
	) {
		return 'not-started';
	}
	if (
		loads.some((load) => {
			return load.idbEnd === null || load.idbEnd > t0;
		})
	) {
		return 'reading';
	}
	if (
		loads.some((load) => {
			return load.decodeEnd === null || load.decodeEnd > t0;
		})
	) {
		return 'decoding';
	}
	return 'ready';
};

type SpinnerTimes = {
	mounted: boolean;
	mountedMs: number;
	visible: boolean;
	visibleMs: number;
};

const findPreviewEvent = (
	snapshot: RecorderSnapshot,
	kind: PreviewEventKind,
	from: number,
): PreviewEvent | undefined => {
	return snapshot.previewEvents.find((event) => {
		return event.kind === kind && event.at >= from;
	});
};

const readSpinner = (
	snapshot: RecorderSnapshot,
	t0: number,
	paintAt: number,
): SpinnerTimes => {
	const on = findPreviewEvent(snapshot, 'spinner-on', t0);
	if (!on) {
		return { mounted: false, mountedMs: 0, visible: false, visibleMs: 0 };
	}
	const offAt =
		findPreviewEvent(snapshot, 'spinner-off', on.at)?.at ?? paintAt;
	const visible = findPreviewEvent(snapshot, 'spinner-visible', on.at);
	const visibleAt =
		visible !== undefined && visible.at <= offAt ? visible.at : null;
	return {
		mounted: true,
		mountedMs: offAt - on.at,
		visible: visibleAt !== null,
		visibleMs: visibleAt === null ? 0 : offAt - visibleAt,
	};
};

const buildTimingFields = (input: ClickInput, times: ClickTimes) => {
	const { t0, handlerStart, handlerEnd, paintAt } = times;
	const commitAt =
		input.after.commits.find((at) => {
			return at >= t0;
		}) ?? paintAt;
	const loads = getTargetLoads(input);
	const decodeEnds = loads
		.map((load) => {
			return load.decodeEnd ?? paintAt;
		})
		.filter((end) => {
			return end > t0;
		});
	const texturesReadyAt = maxOf(decodeEnds, commitAt);
	const draws = input.after.firstDraws.filter((draw) => {
		return (
			draw.drawStart >= t0 &&
			input.target.labels.includes(draw.label)
		);
	});
	const mountAt = maxOf(
		draws.map((draw) => {
			return draw.drawStart;
		}),
		paintAt,
	);
	const lastDrawEnd = maxOf(
		draws.map((draw) => {
			return draw.drawEnd;
		}),
		paintAt,
	);
	const spinner = readSpinner(input.after, t0, paintAt);
	const eventTiming = input.after.eventTimings.find((timing) => {
		return Math.abs(timing.start - t0) < 1;
	});
	return {
		preloadStateAtClick: getPreloadState(loads, t0),
		totalClickToPixelsMs: round(paintAt - t0),
		inputDelayMs: round(handlerStart - t0),
		handlerMs: round(handlerEnd - handlerStart),
		commitMs: round(commitAt - t0),
		waitedOnDecodeMs: round(maxOf(decodeEnds, t0) - t0),
		texturesReadyMs: round(Math.max(commitAt, texturesReadyAt) - t0),
		spinnerMounted: spinner.mounted ? 1 : 0,
		spinnerMountedMs: round(spinner.mountedMs),
		spinnerVisible: spinner.visible ? 1 : 0,
		spinnerVisibleMs: round(spinner.visibleMs),
		revealWaitMs: round(
			Math.max(0, mountAt - Math.max(commitAt, texturesReadyAt)),
		),
		firstDrawCostMs: round(
			sum(
				draws.map((draw) => {
					return draw.drawEnd - draw.drawStart;
				}),
			),
		),
		drawToPaintMs: round(paintAt - lastDrawEnd),
		eventDurationMs: eventTiming ? round(eventTiming.duration) : null,
	};
};

const findWorstFrame = (
	frames: ReadonlyArray<LongFrame>,
): LongFrame | null => {
	return frames.reduce<LongFrame | null>((worst, frame) => {
		if (!worst || frame.blockingDuration > worst.blockingDuration) {
			return frame;
		}
		return worst;
	}, null);
};

const buildCountFields = (input: ClickInput, times: ClickTimes) => {
	const { t0, paintAt } = times;
	const { after } = input;
	const started = after.textureLoads.filter((load) => {
		return isBetween(load.idbStart, t0, paintAt);
	});
	const decoded = after.textureLoads.filter((load) => {
		return (
			load.decodeStart !== null &&
			isBetween(load.decodeStart, t0, paintAt)
		);
	});
	const frames = after.longFrames.filter((frame) => {
		return (
			frame.start <= paintAt && frame.start + frame.duration >= t0
		);
	});
	return {
		reactCommits: after.commits.filter((at) => {
			return isBetween(at, t0, paintAt);
		}).length,
		idbReads: started.length,
		idbBytes: sum(
			started.map((load) => {
				return load.bytes;
			}),
		),
		decodes: decoded.length,
		decodedBytes: sum(
			decoded.map((load) => {
				return load.width * load.height * 4;
			}),
		),
		longFrames: frames.length,
		longFrameBlockingMs: round(
			sum(
				frames.map((frame) => {
					return frame.blockingDuration;
				}),
			),
		),
		longFrameTopScript: findWorstFrame(frames)?.topScript ?? '',
		drawCalls: after.drawCalls - input.before.drawCalls,
		pendingAnimationFrames: after.pendingAnimationFrames,
		canvasCount: input.canvasCount,
	};
};

const buildCdpFields = (input: ClickInput) => {
	const { metricsBefore, metricsAfter, cpuBefore, cpuAfter } = input;
	const delta = (key: string): number => {
		return (metricsAfter[key] ?? 0) - (metricsBefore[key] ?? 0);
	};
	return {
		scriptMs: round(delta('ScriptDuration') * 1000),
		layoutMs: round(delta('LayoutDuration') * 1000),
		styleMs: round(delta('RecalcStyleDuration') * 1000),
		taskMs: round(delta('TaskDuration') * 1000),
		layoutCount: delta('LayoutCount'),
		styleCount: delta('RecalcStyleCount'),
		domNodesDelta: delta('Nodes'),
		listenersDelta: delta('JSEventListeners'),
		heapUsedMb: round((metricsAfter['JSHeapUsedSize'] ?? 0) / MB),
		heapTotalMb: round((metricsAfter['JSHeapTotalSize'] ?? 0) / MB),
		heapDeltaMb: round(delta('JSHeapUsedSize') / MB),
		rendererCpuMs: round(cpuAfter.renderer - cpuBefore.renderer),
		gpuCpuMs: round(cpuAfter.gpu - cpuBefore.gpu),
	};
};

const buildMemoryFields = (input: ClickInput) => {
	const { memoryBefore: before, memoryAfter: after } = input;
	if (!before || !after) {
		return {
			rendererPrivateMb: null,
			rendererPrivateDeltaMb: null,
			gpuPrivateDeltaMb: null,
			gpuMemoryDeltaMb: null,
		};
	}
	return {
		rendererPrivateMb: after.rendererPrivateMb,
		rendererPrivateDeltaMb: round(
			after.rendererPrivateMb - before.rendererPrivateMb,
		),
		gpuPrivateDeltaMb: round(after.gpuPrivateMb - before.gpuPrivateMb),
		gpuMemoryDeltaMb: round(
			after.rendererGpuMemoryMb +
				after.gpuGpuMemoryMb -
				before.rendererGpuMemoryMb -
				before.gpuGpuMemoryMb,
		),
	};
};

export const buildClickRow = (input: ClickInput): ClickRow => {
	const times = readClickTimes(input.after.click);
	return {
		round: input.round,
		scenario: input.scenario,
		target: input.target.name,
		reset: input.reset,
		repeat: input.repeat,
		invalid: input.after.hiddenMs > input.before.hiddenMs,
		...buildTimingFields(input, times),
		...buildCountFields(input, times),
		...buildCdpFields(input),
		...buildMemoryFields(input),
	};
};

export const buildPreloadRows = (
	snapshot: RecorderSnapshot,
	mark: number,
	position: Pick<PreloadRow, 'round' | 'scenario' | 'reset'>,
): Array<PreloadRow> => {
	const mountedAt =
		snapshot.previewEvents.find((event) => {
			return event.kind === 'preview-mounted';
		})?.at ?? mark;
	return snapshot.textureLoads
		.filter((load) => {
			return load.idbStart >= mark;
		})
		.map((load) => {
			const idbEnd = load.idbEnd ?? load.idbStart;
			const decodeStart = load.decodeStart ?? idbEnd;
			const decodeEnd = load.decodeEnd ?? decodeStart;
			return {
				...position,
				atlas: load.atlas,
				failed: load.failed,
				fileMb: round(load.bytes / MB),
				width: load.width,
				height: load.height,
				decodedMb: round((load.width * load.height * 4) / MB),
				idbMs: round(idbEnd - load.idbStart),
				decodeMs: round(decodeEnd - decodeStart),
				startAfterMountMs: round(load.idbStart - mountedAt),
				doneAfterMountMs: round(decodeEnd - mountedAt),
			};
		});
};
