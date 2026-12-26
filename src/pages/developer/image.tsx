import HelmetContainer from '@/components/HelmetContainer';
import { ImageCompressorTool } from '@/components/devtools/ImageCompressorTool';
import { Link } from 'react-router-dom';
import { FiArrowLeft, FiImage } from 'react-icons/fi';

export default function ImagePage() {
    return (
        <div className="min-h-screen pt-24 sm:pt-28 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            <HelmetContainer
                title="Image Compressor & Converter (WebP, PNG, JPG) — IARTY Tools"
                description="Batch compress, resize, and convert PNG, JPG, and WebP images 100% locally in your browser with Canvas. Zero uploads."
                path="/developer/image"
            />
            <div className="mb-6">
                <Link
                    to="/developer"
                    className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--mut)] hover:text-[var(--blue)] transition-colors mb-4"
                >
                    <FiArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Developer Tools</span>
                </Link>
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-blue-50 dark:bg-blue-950/40 text-[var(--blue)] rounded-xl">
                        <FiImage className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl sm:text-4xl font-black text-[var(--fg)] tracking-tight">
                            Image Compressor & Converter
                        </h1>
                        <p className="text-xs sm:text-sm text-[var(--mut)] mt-1">
                            Resize and convert images to WebP, JPEG, or PNG directly on your device with zero uploads.
                        </p>
                    </div>
                </div>
            </div>
            <ImageCompressorTool />
        </div>
    );
}
