import HelmetContainer from '@/components/HelmetContainer';
import { MarkdownPreviewTool } from '@/components/devtools/MarkdownPreviewTool';
import { Link } from 'react-router-dom';
import { FiArrowLeft, FiFileText } from 'react-icons/fi';

export default function MarkdownPage() {
    return (
        <div className="min-h-screen pt-24 sm:pt-28 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            <HelmetContainer
                title="Markdown Live Preview & HTML Export — IARTY Tools"
                description="Write Markdown with instant XSS-safe live preview and export clean HTML locally in your browser."
                path="/developer/markdown"
            />
            <div className="mb-6">
                <Link to="/developer" className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--mut)] hover:text-[var(--blue)] transition-colors mb-4">
                    <FiArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Developer Tools</span>
                </Link>
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-blue-50 dark:bg-blue-950/40 text-[var(--blue)] rounded-xl">
                        <FiFileText className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl sm:text-4xl font-black text-[var(--fg)] tracking-tight">Markdown Live Preview</h1>
                        <p className="text-xs sm:text-sm text-[var(--mut)] mt-1">Preview Markdown in real time and export clean HTML with zero uploads.</p>
                    </div>
                </div>
            </div>
            <MarkdownPreviewTool />
        </div>
    );
}
