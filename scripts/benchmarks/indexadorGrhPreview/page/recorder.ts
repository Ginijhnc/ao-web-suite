import type {
	ArmedClick,
	AutoClickTarget,
	BenchRecorder,
	CanvasFirstDraw,
	EventTiming,
	LongFrame,
	PreviewEvent,
	TextureLoad,
} from './recorder.types';

export const installRecorder = (): void => {
	const PREVIEW_SELECTOR = 'section[aria-label="Vista previa"]';
	const SPINNER_SELECTOR = '[role="progressbar"]';
	const GRAPHICS_STORE = 'graphics';
	const textureLoads: Array<TextureLoad> = [];
	const firstDraws: Array<CanvasFirstDraw> = [];
	const commits: Array<number> = [];
	const longFrames: Array<LongFrame> = [];
	const eventTimings: Array<EventTiming> = [];
	const previewEvents: Array<PreviewEvent> = [];
	const drawnCanvases = new WeakSet<HTMLCanvasElement>();
	const visibleSpinners = new WeakSet<Element>();
	const pendingFrames = new Set<number>();
	const originalRaf = window.requestAnimationFrame.bind(window);
	const originalCaf = window.cancelAnimationFrame.bind(window);
	const originalCreateImageBitmap =
		window.createImageBitmap.bind(window);
	let click: ArmedClick | null = null;
	let autoClick: (AutoClickTarget & { scrolled: boolean }) | null = null;
	let drawCalls = 0;
	let hiddenTotal = 0;
	let hiddenSince: number | null = null;
	let previewPresent = false;
	let spinnerMounted = false;

	const onVisibilityChange = (): void => {
		const now = performance.now();
		if (document.hidden && hiddenSince === null) {
			hiddenSince = now;
			return;
		}
		if (!document.hidden && hiddenSince !== null) {
			hiddenTotal += now - hiddenSince;
			hiddenSince = null;
		}
	};

	const getHiddenMs = (): number => {
		return (
			hiddenTotal +
			(hiddenSince === null ? 0 : performance.now() - hiddenSince)
		);
	};

	document.addEventListener('visibilitychange', onVisibilityChange);
	onVisibilityChange();

	window.requestAnimationFrame = (
		callback: FrameRequestCallback,
	): number => {
		const id = originalRaf((time) => {
			pendingFrames.delete(id);
			callback(time);
		});
		pendingFrames.add(id);
		return id;
	};

	window.cancelAnimationFrame = (id: number): void => {
		pendingFrames.delete(id);
		originalCaf(id);
	};

	const readGraphicBytes = (result: unknown): number => {
		if (
			typeof result !== 'object' ||
			result === null ||
			!('data' in result)
		) {
			return 0;
		}
		return result.data instanceof ArrayBuffer
			? result.data.byteLength
			: 0;
	};

	const trackGraphicRead = (key: unknown, request: IDBRequest): void => {
		const load: TextureLoad = {
			atlas: typeof key === 'string' ? key : 'unknown',
			bytes: 0,
			idbStart: performance.now(),
			idbEnd: null,
			decodeStart: null,
			decodeEnd: null,
			width: 0,
			height: 0,
			failed: false,
		};
		textureLoads.push(load);
		request.addEventListener('success', () => {
			load.idbEnd = performance.now();
			load.bytes = readGraphicBytes(request.result);
		});
		request.addEventListener('error', () => {
			load.idbEnd = performance.now();
			load.failed = true;
		});
	};

	IDBObjectStore.prototype.get = new Proxy(
		IDBObjectStore.prototype.get,
		{
			apply: (target, thisArg: unknown, args: Array<unknown>) => {
				const request: unknown = Reflect.apply(
					target,
					thisArg,
					args,
				);
				if (
					thisArg instanceof IDBObjectStore &&
					thisArg.name === GRAPHICS_STORE &&
					request instanceof IDBRequest
				) {
					trackGraphicRead(args[0], request);
				}
				return request;
			},
		},
	);

	const findLoadForImage = (
		image: ImageBitmapSource,
	): TextureLoad | undefined => {
		if (!(image instanceof Blob)) {
			return undefined;
		}
		return textureLoads.find((load) => {
			return load.decodeStart === null && load.bytes === image.size;
		});
	};

	const timedCreateImageBitmap = async (
		image: ImageBitmapSource,
		options?: ImageBitmapOptions,
	): Promise<ImageBitmap> => {
		const load = findLoadForImage(image);
		if (!load) {
			return originalCreateImageBitmap(image, options);
		}
		load.decodeStart = performance.now();
		try {
			const bitmap = await originalCreateImageBitmap(image, options);
			load.width = bitmap.width;
			load.height = bitmap.height;
			return bitmap;
		} catch (error) {
			load.failed = true;
			throw error;
		} finally {
			load.decodeEnd = performance.now();
		}
	};

	Object.defineProperty(window, 'createImageBitmap', {
		configurable: true,
		writable: true,
		value: timedCreateImageBitmap,
	});

	const isAwaitingLabel = (
		current: ArmedClick,
		label: string,
	): boolean => {
		if (current.t0 === null || current.paintAt !== null) {
			return false;
		}
		return (
			current.expectedLabels.includes(label) &&
			!current.drawnLabels.includes(label)
		);
	};

	const markPaintAfterFrame = (current: ArmedClick): void => {
		originalRaf(() => {
			const channel = new MessageChannel();
			channel.port1.onmessage = () => {
				current.paintAt = performance.now();
			};
			channel.port2.postMessage(null);
		});
	};

	const markClickDraw = (label: string): void => {
		const current = click;
		if (!current || !isAwaitingLabel(current, label)) {
			return;
		}
		current.drawnLabels.push(label);
		if (current.drawnLabels.length === current.expectedLabels.length) {
			markPaintAfterFrame(current);
		}
	};

	const recordFirstDraw = (
		canvas: HTMLCanvasElement,
		drawStart: number,
		drawEnd: number,
	): void => {
		if (drawnCanvases.has(canvas)) {
			return;
		}
		drawnCanvases.add(canvas);
		const label = canvas.getAttribute('aria-label') ?? '';
		firstDraws.push({ label, drawStart, drawEnd });
		markClickDraw(label);
	};

	CanvasRenderingContext2D.prototype.drawImage = new Proxy(
		CanvasRenderingContext2D.prototype.drawImage,
		{
			apply: (target, thisArg: unknown, args: Array<unknown>) => {
				const drawStart = performance.now();
				Reflect.apply(target, thisArg, args);
				const drawEnd = performance.now();
				drawCalls += 1;
				if (thisArg instanceof CanvasRenderingContext2D) {
					recordFirstDraw(thisArg.canvas, drawStart, drawEnd);
				}
			},
		},
	);

	const noop = (): void => {};

	Object.defineProperty(window, '__REACT_DEVTOOLS_GLOBAL_HOOK__', {
		configurable: true,
		value: {
			isDisabled: false,
			supportsFiber: true,
			renderers: new Map(),
			inject: () => {
				return 1;
			},
			onCommitFiberRoot: () => {
				commits.push(performance.now());
			},
			onCommitFiberUnmount: noop,
			onPostCommitFiberRoot: noop,
			onScheduleFiberRoot: noop,
			setStrictMode: noop,
			checkDCE: noop,
		},
	});

	const recordIfVisible = (spinner: Element): void => {
		originalRaf(() => {
			if (visibleSpinners.has(spinner) || !spinner.isConnected) {
				return;
			}
			if (Number(getComputedStyle(spinner).opacity) <= 0) {
				return;
			}
			visibleSpinners.add(spinner);
			previewEvents.push({
				kind: 'spinner-visible',
				at: performance.now(),
			});
		});
	};

	const checkPreview = (): void => {
		const now = performance.now();
		const preview = document.querySelector(PREVIEW_SELECTOR);
		if (preview && !previewPresent) {
			previewEvents.push({ kind: 'preview-mounted', at: now });
		}
		previewPresent = preview !== null;
		const spinners = preview
			? Array.from(preview.querySelectorAll(SPINNER_SELECTOR))
			: [];
		const mounted = spinners.length > 0;
		if (mounted !== spinnerMounted) {
			previewEvents.push({
				kind: mounted ? 'spinner-on' : 'spinner-off',
				at: now,
			});
		}
		spinnerMounted = mounted;
		spinners.forEach(recordIfVisible);
	};

	document.addEventListener(
		'animationstart',
		(event) => {
			const { target } = event;
			if (
				target instanceof Element &&
				target.matches(SPINNER_SELECTOR) &&
				target.closest(PREVIEW_SELECTOR)
			) {
				recordIfVisible(target);
			}
		},
		{ capture: true },
	);

	const findList = (title: string): Element | undefined => {
		return Array.from(
			document.querySelectorAll('ul[aria-labelledby]'),
		).find((list) => {
			const labelId = list.getAttribute('aria-labelledby') ?? '';
			return document.getElementById(labelId)?.textContent === title;
		});
	};

	const findRowButton = (
		list: Element,
		rowPattern: string,
	): HTMLButtonElement | undefined => {
		const pattern = new RegExp(rowPattern);
		return Array.from(list.querySelectorAll('button')).find(
			(button) => {
				return pattern.test(button.textContent);
			},
		);
	};

	const clickAfterNextPaint = (button: HTMLElement): void => {
		originalRaf(() => {
			const channel = new MessageChannel();
			channel.port1.onmessage = () => {
				button.click();
			};
			channel.port2.postMessage(null);
		});
	};

	const tryAutoClick = (): void => {
		const pending = autoClick;
		const list = pending ? findList(pending.listTitle) : undefined;
		if (!pending || !list) {
			return;
		}
		const button = findRowButton(list, pending.rowPattern);
		if (button) {
			autoClick = null;
			clickAfterNextPaint(button);
			return;
		}
		const viewport = list.closest('[tabindex="0"]');
		if (viewport && !pending.scrolled) {
			viewport.scrollTop = pending.scrollTop;
			pending.scrolled = true;
		}
	};

	const onMutations = (): void => {
		checkPreview();
		tryAutoClick();
	};

	new MutationObserver(onMutations).observe(document, {
		childList: true,
		subtree: true,
	});

	const readNumber = (source: object, key: string): number => {
		const value: unknown = Reflect.get(source, key);
		return typeof value === 'number' ? value : 0;
	};

	const readString = (source: object, key: string): string => {
		const value: unknown = Reflect.get(source, key);
		return typeof value === 'string' ? value : '';
	};

	const describeScript = (script: object): string => {
		return [
			readString(script, 'invoker'),
			readString(script, 'sourceFunctionName'),
			readString(script, 'sourceURL'),
		]
			.filter(Boolean)
			.join(' ');
	};

	const readTopScript = (entry: PerformanceEntry): string => {
		const scripts: unknown = Reflect.get(entry, 'scripts');
		if (!Array.isArray(scripts)) {
			return '';
		}
		const objects = scripts.filter((script): script is object => {
			return typeof script === 'object' && script !== null;
		});
		const top = objects.reduce<object | null>((best, script) => {
			if (!best) {
				return script;
			}
			return readNumber(script, 'duration') >
				readNumber(best, 'duration')
				? script
				: best;
		}, null);
		return top ? describeScript(top) : '';
	};

	const observeEntries = (
		type: string,
		onEntry: (entry: PerformanceEntry) => void,
		options: PerformanceObserverInit & { durationThreshold?: number },
	): void => {
		if (!PerformanceObserver.supportedEntryTypes.includes(type)) {
			return;
		}
		new PerformanceObserver((list) => {
			list.getEntries().forEach(onEntry);
		}).observe({ ...options, type, buffered: true });
	};

	observeEntries(
		'long-animation-frame',
		(entry) => {
			longFrames.push({
				start: entry.startTime,
				duration: entry.duration,
				blockingDuration: readNumber(entry, 'blockingDuration'),
				topScript: readTopScript(entry),
			});
		},
		{},
	);

	observeEntries(
		'event',
		(entry) => {
			if (entry.name !== 'click') {
				return;
			}
			eventTimings.push({
				name: entry.name,
				start: entry.startTime,
				duration: entry.duration,
			});
		},
		{ durationThreshold: 16 },
	);

	window.addEventListener(
		'click',
		(event) => {
			if (click?.t0 !== null) {
				return;
			}
			click.t0 = event.timeStamp;
			click.handlerStart = performance.now();
		},
		{ capture: true },
	);

	window.addEventListener('click', () => {
		if (!click || click.t0 === null || click.handlerEnd !== null) {
			return;
		}
		click.handlerEnd = performance.now();
	});

	const getLoadEnd = (load: TextureLoad): number => {
		if (load.decodeEnd !== null) {
			return load.decodeEnd;
		}
		return load.failed ? (load.idbEnd ?? 0) : Number.POSITIVE_INFINITY;
	};

	const armClick = (expectedLabels: ReadonlyArray<string>): void => {
		click = {
			expectedLabels,
			drawnLabels: [],
			t0: null,
			handlerStart: null,
			handlerEnd: null,
			paintAt: null,
		};
	};

	const recorder: BenchRecorder = {
		armClick,
		armAutoClick: (expectedLabels, target) => {
			armClick(expectedLabels);
			autoClick = { ...target, scrolled: false };
		},
		snapshot: (since) => {
			return {
				now: performance.now(),
				textureLoads: textureLoads.filter((load) => {
					return getLoadEnd(load) >= since;
				}),
				firstDraws: firstDraws.filter((draw) => {
					return draw.drawStart >= since;
				}),
				commits: commits.filter((at) => {
					return at >= since;
				}),
				longFrames: longFrames.filter((frame) => {
					return frame.start + frame.duration >= since;
				}),
				eventTimings: eventTimings.filter((timing) => {
					return timing.start >= since;
				}),
				previewEvents: previewEvents.filter((event) => {
					return event.at >= since;
				}),
				click,
				drawCalls,
				hiddenMs: getHiddenMs(),
				pendingAnimationFrames: pendingFrames.size,
			};
		},
	};

	window.benchRecorder = recorder;
};
