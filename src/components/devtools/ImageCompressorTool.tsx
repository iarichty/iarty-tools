import React, { useState } from 'react';
import { FiDownload, FiImage, FiUpload } from 'react-icons/fi';
import { ToolCard } from './ToolCard';
import { downloadBlob } from '@/lib/export';

type OutputFormat = 'image/webp' | 'image/jpeg' | 'image/png';

interface ConvertedItem {
    name: string;
    originalSize: number;
    newSize: number;
    width: number;
    height: number;
    blob: Blob;
    previewUrl: string;
}

const FORMAT_EXT: Record<OutputFormat, string> = {
    'image/webp': 'webp',
    'image/jpeg': 'jpg',
    'image/png': 'png',
};

function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function convertImageFile(
    file: File,
    format: OutputFormat,
    quality: number,
    maxWidth: number,
): Promise<ConvertedItem> {
    const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
        reader.readAsDataURL(file);
    });

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error(`Unsupported image: ${file.name}`));
        el.src = dataUrl;
    });

    const scale = maxWidth > 0 && img.width > maxWidth ? maxWidth / img.width : 1;
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error('Failed to encode image.'))),
            format,
            format === 'image/png' ? undefined : quality,
        );
    });

    const baseName = file.name.replace(/\.[^/.]+$/, '');
    const ext = FORMAT_EXT[format];
    return {
        name: `${baseName}.${ext}`,
        originalSize: file.size,
        newSize: blob.size,
        width,
        height,
        blob,
        previewUrl: URL.createObjectURL(blob),
    };
}

export const ImageCompressorTool: React.FC = () => {
    const [format, setFormat] = useState<OutputFormat>('image/webp');
    const [quality, setQuality] = useState(0.8);
    const [maxWidth, setMaxWidth] = useState(1920);
    const [items, setItems] = useState<ConvertedItem[]>([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const clearItems = () => {
        items.forEach((it) => URL.revokeObjectURL(it.previewUrl));
        setItems([]);
        setError(null);
    };

    const handleFiles = async (files: FileList | null) => {
        if (!files || files.length === 0) return;
        setBusy(true);
        setError(null);
        try {
            const converted: ConvertedItem[] = [];
            for (const file of Array.from(files)) {
                converted.push(await convertImageFile(file, format, quality, maxWidth));
            }
            setItems((prev) => [...converted, ...prev]);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Conversion failed.');
        } finally {
            setBusy(false);
        }
    };

    const downloadZip = async () => {
        if (items.length === 0) return;
        const { default: JSZip } = await import('jszip');
        const zip = new JSZip();
        items.forEach((it) => zip.file(it.name, it.blob));
        const blob = await zip.generateAsync({ type: 'blob' });
        downloadBlob(blob, 'compressed-images.zip');
    };

    return (
        <ToolCard
            title="Image Compressor & Converter"
            description="Batch compress, resize, and convert images to WebP, JPEG, or PNG — 100% in your browser."
            icon={<FiImage className="w-5 h-5" />}
            badge="Canvas"
            onClear={clearItems}
        >
            <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                            Output Format
                        </label>
                        <select
                            value={format}
                            onChange={(e) => setFormat(e.target.value as OutputFormat)}
                            className="w-full rounded-xl border border-[var(--line)] bg-[var(--soft)] px-3 py-2 text-sm font-semibold text-[var(--fg)]"
                        >
                            <option value="image/webp">WebP (Smallest)</option>
                            <option value="image/jpeg">JPEG</option>
                            <option value="image/png">PNG (Lossless)</option>
                        </select>
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                            Quality ({Math.round(quality * 100)}%)
                        </label>
                        <input
                            type="range"
                            min={0.1}
                            max={1}
                            step={0.05}
                            value={quality}
                            disabled={format === 'image/png'}
                            onChange={(e) => setQuality(Number(e.target.value))}
                            className="w-full accent-blue-600"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                            Max Width (px, 0 = keep)
                        </label>
                        <input
                            type="number"
                            min={0}
                            max={8000}
                            step={100}
                            value={maxWidth}
                            onChange={(e) => setMaxWidth(Number(e.target.value))}
                            className="w-full rounded-xl border border-[var(--line)] bg-[var(--soft)] px-3 py-2 text-sm font-semibold text-[var(--fg)]"
                        />
                    </div>
                </div>

                <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--line)] bg-[var(--soft)] px-6 py-10 text-center transition-colors hover:border-blue-500">
                    <FiUpload className="mb-2 h-6 w-6 text-blue-600" />
                    <span className="text-sm font-bold text-[var(--fg)]">
                        {busy ? 'Converting images…' : 'Drop or choose images (PNG, JPG, WebP)'}
                    </span>
                    <span className="mt-1 text-xs text-[var(--mut)]">
                        Processed locally via Canvas · Zero uploads
                    </span>
                    <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => handleFiles(e.target.files)}
                    />
                </label>

                {error && (
                    <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700 dark:border-red-500/30 dark:bg-red-950/30 dark:text-red-300">
                        {error}
                    </div>
                )}

                {items.length > 0 && (
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                                Converted ({items.length})
                            </span>
                            <button
                                type="button"
                                onClick={downloadZip}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                            >
                                <FiDownload className="h-3.5 w-3.5" />
                                Download All ZIP
                            </button>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                            {items.map((item, idx) => {
                                const saved =
                                    item.originalSize > 0
                                        ? Math.round((1 - item.newSize / item.originalSize) * 100)
                                        : 0;
                                return (
                                    <div
                                        key={`${item.name}-${idx}`}
                                        className="flex items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--soft)] p-3"
                                    >
                                        <img
                                            src={item.previewUrl}
                                            alt={item.name}
                                            className="h-14 w-14 rounded-lg object-cover"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-xs font-bold text-[var(--fg)]">
                                                {item.name}
                                            </p>
                                            <p className="text-[11px] text-[var(--mut)]">
                                                {item.width}×{item.height} ·{' '}
                                                {formatBytes(item.originalSize)} →{' '}
                                                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                                    {formatBytes(item.newSize)} ({saved > 0 ? `-${saved}%` : `+${Math.abs(saved)}%`})
                                                </span>
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => downloadBlob(item.blob, item.name)}
                                            className="rounded-lg border border-[var(--line)] p-2 text-[var(--fg)] hover:bg-[var(--card)]"
                                            title="Download"
                                        >
                                            <FiDownload className="h-4 w-4" />
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </ToolCard>
    );
};
