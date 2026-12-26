import HelmetContainer from '@/components/HelmetContainer';
import { HttpStatusTool } from '@/components/devtools/HttpStatusTool';
import { Link } from 'react-router-dom';
import { FiArrowLeft, FiGlobe } from 'react-icons/fi';

export default function HttpStatusPage() {
    return (
        <div className="min-h-screen pt-24 sm:pt-28 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            <HelmetContainer
                title="HTTP Status Code Cheat Sheet (1xx–5xx) — IARTY Tools"
                description="Fast offline HTTP status code reference from 100 Continue to 504 Gateway Timeout with search and category filters."
                path="/developer/http"
            />
            <div className="mb-6">
                <Link to="/developer" className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--mut)] hover:text-[var(--blue)] transition-colors mb-4">
                    <FiArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Developer Tools</span>
                </Link>
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-blue-50 dark:bg-blue-950/40 text-[var(--blue)] rounded-xl">
                        <FiGlobe className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl sm:text-4xl font-black text-[var(--fg)] tracking-tight">HTTP Status Codes</h1>
                        <p className="text-xs sm:text-sm text-[var(--mut)] mt-1">Quick offline lookup for standard HTTP status codes and meanings.</p>
                    </div>
                </div>
            </div>
            <HttpStatusTool />
        </div>
    );
}
