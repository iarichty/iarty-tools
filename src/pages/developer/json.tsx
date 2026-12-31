import { useState } from 'react';
import HelmetContainer from '@/components/HelmetContainer';
import { JsonFormatterTool } from '@/components/devtools/JsonFormatterTool';
import { JsonValidatorTool } from '@/components/devtools/JsonValidatorTool';
import { Link } from 'react-router-dom';
import { FiArrowLeft, FiCode } from 'react-icons/fi';

export default function JsonToolsPage() {
    const [tab, setTab] = useState<'format' | 'validate'>('format');

    return (
        <div className="min-h-screen pt-24 sm:pt-28 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            <HelmetContainer
                title="JSON Formatter, Beautifier & Validator — IARTY Tools"
                description="Free online JSON Formatter, Beautifier, Minifier, and Validator. Convert JSON to YAML, XML, CSV, TypeScript with 100% client-side privacy."
                path="/developer/json"
                faq={[
                    {
                        question: 'Is my JSON uploaded to any server?',
                        answer: 'No. All JSON beautification, sorting, and validation occurs entirely in your browser.'
                    },
                    {
                        question: 'Can I validate against custom JSON Schema?',
                        answer: 'Yes, the validator supports real-time syntax checking as well as custom JSON schema validation.'
                    }
                ]}
            />

            <div className="mb-6">
                <Link
                    to="/developer"
                    className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--mut)] hover:text-[var(--blue)] transition-colors mb-4"
                >
                    <FiArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Developer Tools</span>
                </Link>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-blue-50 dark:bg-blue-950/40 text-[var(--blue)] rounded-xl">
                            <FiCode className="w-6 h-6" />
                        </div>
                        <div>
                            <h1 className="text-2xl sm:text-4xl font-black text-[var(--fg)] tracking-tight">
                                JSON Formatter &amp; Validator
                            </h1>
                            <p className="text-xs sm:text-sm text-[var(--mut)] mt-1">
                                Format, minify, sort keys, convert to YAML/XML/CSV/TS, and validate JSON Schema.
                            </p>
                        </div>
                    </div>

                    <div className="inline-flex rounded-xl border border-[var(--line)] bg-[var(--soft)] p-1 self-start">
                        <button
                            type="button"
                            onClick={() => setTab('format')}
                            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                                tab === 'format'
                                    ? 'bg-[var(--card)] text-[var(--blue)] shadow-xs'
                                    : 'text-[var(--mut)] hover:text-[var(--fg)]'
                            }`}
                        >
                            Format &amp; Convert
                        </button>
                        <button
                            type="button"
                            onClick={() => setTab('validate')}
                            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                                tab === 'validate'
                                    ? 'bg-[var(--card)] text-[var(--blue)] shadow-xs'
                                    : 'text-[var(--mut)] hover:text-[var(--fg)]'
                            }`}
                        >
                            Validate &amp; Schema
                        </button>
                    </div>
                </div>
            </div>

            {tab === 'format' ? <JsonFormatterTool /> : <JsonValidatorTool />}
        </div>
    );
}

