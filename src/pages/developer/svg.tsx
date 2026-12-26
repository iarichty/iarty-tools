import HelmetContainer from '@/components/HelmetContainer';
import { SvgOptimizerTool } from '@/components/devtools/SvgOptimizerTool';
import { Link } from 'react-router-dom';
import { FiArrowLeft, FiFeather } from 'react-icons/fi';

export default function SvgPage() {
    return (
        <div className="min-h-screen pt-24 sm:pt-28 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            <HelmetContainer
                title="SVG Optimizer & React JSX Converter — IARTY Tools"
                description="Minify inline SVG markup, strip comments, and convert SVG attributes to React JSX 100% locally."
                path="/developer/svg"
            />
            <div className="mb-6">
                <Link to="/developer" className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--mut)] hover:text-[var(--blue)] transition-colors mb-4">
                    <FiArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Developer Tools</span>
                </Link>
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-blue-50 dark:bg-blue-950/40 text-[var(--blue)] rounded-xl">
                        <FiFeather className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl sm:text-4xl font-black text-[var(--fg)] tracking-tight">SVG Optimizer & JSX</h1>
                        <p className="text-xs sm:text-sm text-[var(--mut)] mt-1">Clean up SVG files and convert them to ready-to-use React JSX components.</p>
                    </div>
                </div>
            </div>
            <SvgOptimizerTool />
        </div>
    );
}
