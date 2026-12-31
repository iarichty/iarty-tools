import { useCallback, useEffect, useRef, useState } from 'react';
import type {
    AnalysisPlatform,
    WorkerRequest,
    WorkerResponse,
    WorkerStage,
} from '@/lib/analysis/analysis.worker';
import type { AnalysisResult } from '@/lib/analysis/types';

export interface AnalysisProgress {
    stage: WorkerStage;
    percent: number;
}

interface AnalysisState {
    isLoading: boolean;
    error: string | null;
    suggestedPlatform: AnalysisPlatform | null;
    result: AnalysisResult | null;
    progress: AnalysisProgress | null;
}

const INITIAL: AnalysisState = {
    isLoading: false,
    error: null,
    suggestedPlatform: null,
    result: null,
    progress: null,
};

export const MAX_FILE_BYTES = 200 * 1024 * 1024; // 200 MB

/** Validates the chosen ZIP file and returns an error message, or null if it's OK. */
export function validateZipFile(file: File): string | null {
    const looksLikeZip =
        file.name.toLowerCase().endsWith('.zip') ||
        file.type === 'application/zip' ||
        file.type === 'application/x-zip-compressed';
    if (!looksLikeZip) {
        return 'Please select the .zip file you exported from the platform.';
    }
    if (file.size > MAX_FILE_BYTES) {
        return `That file is too large (${Math.round(
            file.size / 1024 / 1024,
        )} MB). Please upload an export smaller than 200 MB.`;
    }
    return null;
}

function isRawExportFile(file: File): boolean {
    const lower = file.name.toLowerCase();
    return lower.endsWith('.json') || lower.endsWith('.html') || lower.endsWith('.js');
}

/**
 * Runs ZIP/JSON/HTML parsing in a Web Worker so the main thread stays responsive.
 * Supports single `.zip` archives as well as multiple raw `.json` / `.html` / `.js` files.
 */
export function useAnalysis(platform: AnalysisPlatform) {
    const workerRef = useRef<Worker | null>(null);
    const [state, setState] = useState<AnalysisState>(INITIAL);

    useEffect(() => {
        const worker = new Worker(
            new URL('../lib/analysis/analysis.worker.ts', import.meta.url),
            { type: 'module' },
        );

        worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
            const data = event.data;
            if (typeof data.ok === 'string' && data.ok === 'progress') {
                setState((prev) => ({
                    ...prev,
                    progress: { stage: data.stage, percent: data.percent },
                }));
            } else if (data.ok === true) {
                setState({
                    isLoading: false,
                    error: null,
                    suggestedPlatform: null,
                    result: data.result,
                    progress: null,
                });
            } else if (data.ok === false) {
                setState({
                    isLoading: false,
                    error: data.error,
                    suggestedPlatform: data.suggestedPlatform ?? null,
                    result: null,
                    progress: null,
                });
            }
        };

        worker.onerror = (event) => {
            const detail = event instanceof ErrorEvent ? event.message : '';
            setState({
                isLoading: false,
                error:
                    detail ||
                    'Could not process this file. Make sure it is the unmodified ZIP exported by the platform.',
                suggestedPlatform: null,
                result: null,
                progress: null,
            });
        };

        workerRef.current = worker;
        return () => worker.terminate();
    }, []);

    const analyze = useCallback(
        async (input: File | File[]) => {
            const files = Array.isArray(input) ? input : [input];
            if (files.length === 0) return;

            setState({
                isLoading: true,
                error: null,
                suggestedPlatform: null,
                result: null,
                progress: { stage: 'unzipping', percent: 0 },
            });

            try {
                let buffer: ArrayBuffer;
                if (files.length === 1 && !isRawExportFile(files[0])) {
                    const validationError = validateZipFile(files[0]);
                    if (validationError) {
                        setState({
                            isLoading: false,
                            error: validationError,
                            suggestedPlatform: null,
                            result: null,
                            progress: null,
                        });
                        return;
                    }
                    buffer = await files[0].arrayBuffer();
                } else {
                    const rawFiles = files.filter(isRawExportFile);
                    if (rawFiles.length === 0) {
                        setState({
                            isLoading: false,
                            error: 'Please upload a .zip archive or raw .json / .html / .js export files.',
                            suggestedPlatform: null,
                            result: null,
                            progress: null,
                        });
                        return;
                    }
                    const totalRawBytes = rawFiles.reduce((sum, f) => sum + f.size, 0);
                    if (totalRawBytes > 200 * 1024 * 1024) {
                        setState({
                            isLoading: false,
                            error: 'Total uploaded file size exceeds the 200 MB limit.',
                            suggestedPlatform: null,
                            result: null,
                            progress: null,
                        });
                        return;
                    }
                    // Bundle raw files into an in-memory ZIP so the worker reuses one safe path.
                    const { default: JSZip } = await import('jszip');
                    const zip = new JSZip();
                    for (const f of rawFiles) {
                        zip.file(f.name, await f.arrayBuffer());
                    }
                    buffer = await zip.generateAsync({ type: 'arraybuffer' });
                }

                if (!workerRef.current) {
                    setState({
                        isLoading: false,
                        error: 'The analyzer is not ready yet. Please try again.',
                        suggestedPlatform: null,
                        result: null,
                        progress: null,
                    });
                    return;
                }
                const message: WorkerRequest = { platform, buffer };
                workerRef.current.postMessage(message, [buffer]);
            } catch {
                setState({
                    isLoading: false,
                    error: 'Could not read the selected file(s).',
                    suggestedPlatform: null,
                    result: null,
                    progress: null,
                });
            }
        },
        [platform],
    );

    const setResult = useCallback((result: AnalysisResult) => {
        setState({ isLoading: false, error: null, suggestedPlatform: null, result, progress: null });
    }, []);

    const reset = useCallback(() => setState(INITIAL), []);

    return { ...state, analyze, setResult, reset };
}
