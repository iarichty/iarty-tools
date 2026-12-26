import HelmetContainer from '@/components/HelmetContainer';
import { ChmodCidrTool } from '@/components/devtools/ChmodCidrTool';
import { Link } from 'react-router-dom';
import { FiArrowLeft, FiSliders } from 'react-icons/fi';

export default function ChmodPage() {
    return (
        <div className="min-h-screen pt-24 sm:pt-28 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            <HelmetContainer
                title="Chmod & IPv4 CIDR Subnet Calculator — IARTY Tools"
                description="Calculate Linux chmod permissions (octal/symbolic) and IPv4 CIDR subnet ranges instantly offline."
                path="/developer/chmod"
            />
            <div className="mb-6">
                <Link to="/developer" className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--mut)] hover:text-[var(--blue)] transition-colors mb-4">
                    <FiArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Developer Tools</span>
                </Link>
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-blue-50 dark:bg-blue-950/40 text-[var(--blue)] rounded-xl">
                        <FiSliders className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl sm:text-4xl font-black text-[var(--fg)] tracking-tight">Chmod & CIDR Calculator</h1>
                        <p className="text-xs sm:text-sm text-[var(--mut)] mt-1">Convert Unix file permissions and calculate IPv4 subnets in your browser.</p>
                    </div>
                </div>
            </div>
            <ChmodCidrTool />
        </div>
    );
}
