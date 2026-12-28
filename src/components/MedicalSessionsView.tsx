'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
    MedicalSessionData,
    DoctorOption,
    createMedicalSession,
    createMultipleMedicalSessions,
    updateMedicalSession,
    deleteMedicalSession,
} from '@/actions/medicalSessions';
import MedicalSessionDialog, { MultipleSessionsInput } from './MedicalSessionDialog';
import ConfirmDeleteDialog from './ConfirmDeleteDialog';

// Icons
const EditIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" /></svg>
);
const TrashIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /></svg>
);
const SearchIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
);
const BellIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
);
const PlusIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2" /><line x1="16" x2="16" y1="2" y2="6" /><line x1="8" x2="8" y1="2" y2="6" /><line x1="3" x2="21" y1="10" y2="10" /><line x1="12" x2="12" y1="14" y2="18" /><line x1="10" x2="14" y1="16" y2="16" /></svg>
);
const ColumnsIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2" /><line x1="12" x2="12" y1="3" y2="21" /><line x1="3" x2="21" y1="12" y2="12" /></svg>
);

// Highlights search matches without injecting HTML.
function Highlight({ text, query }: { text: string; query: string }) {
    const q = query.trim().toLowerCase();
    if (!q) return <>{text}</>;
    const parts: React.ReactNode[] = [];
    const lower = text.toLowerCase();
    let i = 0;
    while (i < text.length) {
        const idx = lower.indexOf(q, i);
        if (idx === -1) {
            parts.push(text.slice(i));
            break;
        }
        if (idx > i) parts.push(text.slice(i, idx));
        parts.push(
            <mark key={idx} className="bg-yellow-200 text-slate-900 rounded-sm">{text.slice(idx, idx + q.length)}</mark>
        );
        i = idx + q.length;
    }
    return <>{parts}</>;
}

export default function MedicalSessionsView({
    initialSessions,
    doctors,
}: {
    initialSessions: MedicalSessionData[];
    doctors: DoctorOption[];
}) {
    const router = useRouter();
    const [sessions, setSessions] = useState<MedicalSessionData[]>(initialSessions);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingSession, setEditingSession] = useState<MedicalSessionData | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [showAllColumns, setShowAllColumns] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedIndex, setSelectedIndex] = useState(0);

    // Sync state if initialSessions updates (from server revalidation)
    React.useEffect(() => {
        setSessions(initialSessions);
    }, [initialSessions]);

    const filteredSessions = React.useMemo(() => {
        if (!searchQuery.trim()) return sessions;
        const q = searchQuery.toLowerCase().trim();
        return sessions.filter((s) =>
            s.sessionId.toLowerCase().includes(q) ||
            (s.description && s.description.toLowerCase().includes(q)) ||
            (s.doctorName && s.doctorName.toLowerCase().includes(q)) ||
            s.date.includes(q)
        );
    }, [sessions, searchQuery]);

    React.useEffect(() => {
        setSelectedIndex(0);
    }, [searchQuery]);

    const handleSaveSingle = async (data: MedicalSessionData) => {
        const res = data.id ? await updateMedicalSession(data) : await createMedicalSession(data);
        if (!res.success) throw new Error(res.error);
    };

    const handleSaveMultiple = async (data: MultipleSessionsInput) => {
        const res = await createMultipleMedicalSessions(data);
        if (!res.success) throw new Error(res.error);
    };

    const handleDelete = async () => {
        if (!deletingId) return;
        setIsDeleting(true);
        const res = await deleteMedicalSession(deletingId);
        setIsDeleting(false);
        if (!res.success) alert(res.error);
        setDeletingId(null);
    };

    const openCreateDialog = () => {
        setEditingSession(null);
        setDialogOpen(true);
    };

    const openEditDialog = (s: MedicalSessionData) => {
        setEditingSession(s);
        setDialogOpen(true);
    };

    const openPreview = (s: MedicalSessionData) => {
        if (s.id) router.push(`/medical-sessions/${s.id}`);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (filteredSessions.length === 0) return;
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIndex((prev) => (prev < filteredSessions.length - 1 ? prev + 1 : prev));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIndex((prev) => (prev > 0 ? prev - 1 : prev));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            const selected = filteredSessions[selectedIndex];
            if (selected) openPreview(selected);
        }
    };

    const hideable = showAllColumns ? '' : 'hidden lg:table-cell';
    const cell = 'px-3 py-3 lg:px-6 lg:py-4';

    return (
        <div className="flex-1 min-h-screen bg-slate-50 transition-colors dark:bg-slate-900">
            <header className="sticky top-0 z-30 flex h-20 w-full items-center justify-between border-b border-slate-200 bg-white/80 px-4 md:px-6 lg:px-8 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
                <div className="flex flex-col">
                    <h1 className="text-xl font-bold text-slate-800 dark:text-white">Medical Session</h1>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Create and manage medical sessions</p>
                </div>

                <div className="flex items-center gap-6">
                    <div className="relative hidden md:block md:w-56 lg:w-96">
                        <div className="relative">
                            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                                <SearchIcon />
                            </div>
                            <input
                                type="search"
                                autoFocus
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={handleKeyDown}
                                className="block w-full rounded-full border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition-all dark:bg-slate-800 dark:border-slate-700 dark:text-white shadow-sm"
                                placeholder="Search by Session ID, Doctor, Date..."
                            />
                            {searchQuery && (
                                <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                                    <span className="text-xs text-slate-400 bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded">
                                        {filteredSessions.length} found
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>

                    <button className="relative rounded-full bg-slate-100 p-2.5 text-slate-600 hover:bg-slate-200 hover:text-teal-600 transition-colors dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700">
                        <BellIcon />
                        <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900"></span>
                    </button>
                </div>
            </header>

            <main className="p-4 md:p-6 lg:p-8">
                <div className="rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700 overflow-hidden">
                    <div className="flex items-center justify-between border-b border-slate-200 px-3 lg:px-6 py-4 lg:py-5 dark:border-slate-700">
                        <h3 className="text-lg font-semibold text-slate-800 dark:text-white">Medical Sessions</h3>
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => setShowAllColumns(!showAllColumns)}
                                className={`lg:hidden flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${showAllColumns ? 'bg-teal-50 text-teal-700 ring-1 ring-teal-200 dark:bg-teal-900/30 dark:text-teal-400 dark:ring-teal-800' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300'}`}
                                title={showAllColumns ? 'Show fewer columns' : 'Show all columns'}
                            >
                                <ColumnsIcon />
                                {showAllColumns ? 'Fewer' : 'All Cols'}
                            </button>
                            <div className="flex gap-1">
                                <kbd className="hidden sm:inline-block rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">↓</kbd>
                                <kbd className="hidden sm:inline-block rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">↑</kbd>
                                <span className="text-xs text-slate-400 ml-1">to navigate</span>
                            </div>
                            <div className="flex gap-1 ml-3">
                                <kbd className="hidden sm:inline-block rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">Enter</kbd>
                                <span className="text-xs text-slate-400 ml-1">to open</span>
                            </div>
                            <button
                                onClick={openCreateDialog}
                                className="flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 transition-colors ml-3"
                            >
                                <PlusIcon />
                                <span className="hidden sm:inline">Create Session</span>
                            </button>
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-slate-500 dark:bg-slate-900/50 dark:text-slate-400">
                                <tr>
                                    <th className={`${cell} font-medium`}>Session ID</th>
                                    <th className={`${cell} font-medium ${hideable}`}>Description</th>
                                    <th className={`${cell} font-medium`}>Assigned Doctor</th>
                                    <th className={`${cell} font-medium`}>Date</th>
                                    <th className={`${cell} font-medium ${hideable}`}>Start Time</th>
                                    <th className={`${cell} font-medium ${hideable}`}>End Time</th>
                                    <th className={`${cell} font-medium`}>No of Appointments</th>
                                    <th className={`${cell} font-medium text-right`}>Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                                {filteredSessions.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="px-6 py-12 text-center text-slate-500">
                                            {searchQuery ? (
                                                <div className="flex flex-col items-center gap-2">
                                                    <span className="text-lg font-medium text-slate-900 dark:text-white">No sessions found</span>
                                                    <span className="text-slate-500">No matches for &quot;{searchQuery}&quot;</span>
                                                </div>
                                            ) : (
                                                'No medical sessions created yet.'
                                            )}
                                        </td>
                                    </tr>
                                ) : (
                                    filteredSessions.map((s, index) => {
                                        const isSelected = index === selectedIndex;
                                        return (
                                            <tr
                                                key={s.id}
                                                onClick={() => openPreview(s)}
                                                className={`transition-colors cursor-pointer group ${isSelected
                                                    ? 'bg-teal-50 dark:bg-teal-900/30 ring-1 ring-inset ring-teal-500/50'
                                                    : 'hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                                    }`}
                                            >
                                                <td className={`${cell} text-slate-600 dark:text-slate-400 font-mono`}>
                                                    <div className="flex items-center gap-2">
                                                        <Highlight text={s.sessionId} query={searchQuery} />
                                                        {s.status === 'ONGOING' && (
                                                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-sans text-xs font-medium text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:ring-emerald-800">
                                                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                                                Ongoing
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className={`${cell} text-slate-600 dark:text-slate-400 truncate max-w-xs ${hideable}`} title={s.description || ''}>
                                                    {s.description ? <Highlight text={s.description} query={searchQuery} /> : '-'}
                                                </td>
                                                <td className={`${cell} font-medium text-slate-900 dark:text-white`}>
                                                    <Highlight text={s.doctorName || '-'} query={searchQuery} />
                                                </td>
                                                <td className={`${cell} text-slate-600 dark:text-slate-400`}>
                                                    <Highlight text={s.date} query={searchQuery} />
                                                </td>
                                                <td className={`${cell} text-slate-600 dark:text-slate-400 ${hideable}`}>{s.startTime}</td>
                                                <td className={`${cell} text-slate-600 dark:text-slate-400 ${hideable}`}>{s.endTime}</td>
                                                <td className={`${cell} text-slate-600 dark:text-slate-400`}>{s.noOfAppointments}</td>
                                                <td className={`${cell} text-right`}>
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                openEditDialog(s);
                                                            }}
                                                            className="p-2 text-slate-400 hover:text-teal-600 transition-colors"
                                                            title="Edit"
                                                        >
                                                            <EditIcon />
                                                        </button>
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                if (s.id) setDeletingId(s.id);
                                                            }}
                                                            className="p-2 text-slate-400 hover:text-rose-600 transition-colors"
                                                            title="Delete"
                                                        >
                                                            <TrashIcon />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </main>

            <MedicalSessionDialog
                open={dialogOpen}
                onClose={() => setDialogOpen(false)}
                session={editingSession}
                doctors={doctors}
                onSaveSingle={handleSaveSingle}
                onSaveMultiple={handleSaveMultiple}
            />

            <ConfirmDeleteDialog
                open={!!deletingId}
                isDeleting={isDeleting}
                title="Delete Session"
                message="This will permanently delete this medical session. This action cannot be undone."
                onConfirm={handleDelete}
                onCancel={() => setDeletingId(null)}
            />
        </div>
    );
}
