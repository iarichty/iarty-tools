import React, { useMemo, useState } from 'react';
import { FiSliders } from 'react-icons/fi';
import { CopyButton, ToolCard } from './ToolCard';
import {
    calculateCidr,
    chmodToOctal,
    chmodToSymbolic,
    octalToChmod,
    type ChmodState,
} from '@/lib/devtools/networkTools';

export const ChmodCidrTool: React.FC = () => {
    const [tab, setTab] = useState<'chmod' | 'cidr'>('chmod');
    const [chmod, setChmod] = useState<ChmodState>({
        owner: [true, true, true],
        group: [true, false, true],
        other: [true, false, true],
    });
    const [cidrInput, setCidrInput] = useState('192.168.1.0/24');

    const octal = chmodToOctal(chmod);
    const symbolic = chmodToSymbolic(chmod);
    const cidr = useMemo(() => calculateCidr(cidrInput), [cidrInput]);

    const toggleBit = (role: keyof ChmodState, idx: 0 | 1 | 2) => {
        setChmod((prev) => {
            const copy: [boolean, boolean, boolean] = [...prev[role]] as [boolean, boolean, boolean];
            copy[idx] = !copy[idx];
            return { ...prev, [role]: copy };
        });
    };

    return (
        <ToolCard
            title="Chmod & CIDR Calculator"
            description="Convert Unix file permissions (octal/symbolic) and calculate IPv4 CIDR subnet ranges locally."
            icon={<FiSliders className="w-5 h-5" />}
            badge="SysAdmin"
        >
            <div className="space-y-5">
                <div className="inline-flex rounded-xl border border-[var(--line)] bg-[var(--soft)] p-0.5 text-xs font-bold">
                    <button
                        type="button"
                        onClick={() => setTab('chmod')}
                        className={`rounded-lg px-4 py-1.5 ${tab === 'chmod' ? 'bg-blue-600 text-white' : 'text-[var(--mut)]'}`}
                    >
                        Chmod Permissions
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('cidr')}
                        className={`rounded-lg px-4 py-1.5 ${tab === 'cidr' ? 'bg-blue-600 text-white' : 'text-[var(--mut)]'}`}
                    >
                        IPv4 CIDR Subnet
                    </button>
                </div>

                {tab === 'chmod' ? (
                    <div className="space-y-4">
                        <div className="grid gap-3 sm:grid-cols-3">
                            {(['owner', 'group', 'other'] as const).map((role) => (
                                <div key={role} className="rounded-xl border border-[var(--line)] bg-[var(--soft)] p-4">
                                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                                        {role}
                                    </p>
                                    {(['Read (4)', 'Write (2)', 'Execute (1)'] as const).map((label, idx) => (
                                        <label key={label} className="flex items-center gap-2 py-1 text-sm text-[var(--fg)]">
                                            <input
                                                type="checkbox"
                                                checked={chmod[role][idx]}
                                                onChange={() => toggleBit(role, idx as 0 | 1 | 2)}
                                                className="accent-blue-600"
                                            />
                                            {label}
                                        </label>
                                    ))}
                                </div>
                            ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--soft)] p-4">
                            <input
                                value={octal}
                                maxLength={3}
                                onChange={(e) => {
                                    const parsed = octalToChmod(e.target.value);
                                    if (parsed) setChmod(parsed);
                                }}
                                className="w-24 rounded-lg border border-[var(--line)] bg-[var(--card)] px-3 py-2 font-mono text-lg font-black text-[var(--fg)]"
                            />
                            <span className="font-mono text-lg font-bold text-blue-600 dark:text-blue-400">
                                {symbolic}
                            </span>
                            <span className="font-mono text-sm text-[var(--mut)]">chmod {octal} file</span>
                            <CopyButton text={`chmod ${octal}`} label="Copy Command" />
                        </div>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <input
                            value={cidrInput}
                            onChange={(e) => setCidrInput(e.target.value)}
                            placeholder="192.168.1.0/24"
                            className="w-full max-w-sm rounded-xl border border-[var(--line)] bg-[var(--soft)] px-4 py-2.5 font-mono text-base font-bold text-[var(--fg)] outline-none focus:border-blue-500"
                        />
                        {!cidr.valid ? (
                            <p className="text-xs font-semibold text-red-600 dark:text-red-400">{cidr.error}</p>
                        ) : (
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {[
                                    ['Network Address', cidr.network],
                                    ['Broadcast Address', cidr.broadcast],
                                    ['Subnet Mask', cidr.netmask],
                                    ['First Usable Host', cidr.firstHost],
                                    ['Last Usable Host', cidr.lastHost],
                                    ['Usable / Total', `${cidr.usableHosts.toLocaleString()} / ${cidr.totalAddresses.toLocaleString()}`],
                                ].map(([label, val]) => (
                                    <div key={label} className="rounded-xl border border-[var(--line)] bg-[var(--soft)] p-3.5">
                                        <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">{label}</p>
                                        <p className="mt-1 font-mono text-sm font-bold text-[var(--fg)]">{val}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </ToolCard>
    );
};
