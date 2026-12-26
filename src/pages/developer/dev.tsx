import HelmetContainer from '@/components/HelmetContainer';
import { DevUtilitiesSuiteTool } from '@/components/devtools/DevUtilitiesSuiteTool';
import { Link } from 'react-router-dom';
import { FiArrowLeft, FiCpu } from 'react-icons/fi';

export default function DevHelpersPage() {
    return (
        <div className="min-h-screen pt-24 sm:pt-28 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            <HelmetContainer
                title="Dev Helpers (JWT Decoder, Timestamp, Color, SQL) — IARTY Tools"
                description="Decode JWT tokens, convert Unix timestamps, pick colors, and format SQL queries 100% locally in your browser."
                path="/developer/dev"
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
                        <FiCpu className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl sm:text-4xl font-black text-[var(--fg)] tracking-tight">
                            Dev Helpers
                        </h1>
                        <p className="text-xs sm:text-sm text-[var(--mut)] mt-1">
                            JWT token decoder, Unix timestamp converter, color picker, and SQL formatter — zero server requests.
                        </p>
                    </div>
                </div>
            </div>
            <DevUtilitiesSuiteTool />
        </div>
    );
}
