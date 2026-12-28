'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
    MedicalSessionData,
    SessionStatus,
    startMedicalSession,
    stopMedicalSession,
    changeCurrentNumber,
} from '@/actions/medicalSessions';
import MedicalSessionHeader from './MedicalSessionHeader';
import ConfirmDeleteDialog from './ConfirmDeleteDialog';

const PlayIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="6 3 20 12 6 21 6 3" /></svg>
);
const StopIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="14" x="5" y="5" rx="2" /></svg>
);
const ChevronLeft = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
);
const ChevronRight = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
);
const ClockIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
);

function todayLocal() {
    const d = new Date();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
}

export default function MedicalSessionPreview({ session }: { session: MedicalSessionData }) {
    const router = useRouter();
    const [status, setStatus] = useState<SessionStatus>(session.status || 'NOT_STARTED');
    const [current, setCurrent] = useState(session.currentNumber || 0);
    const [busy, setBusy] = useState(false);
    const [confirm, setConfirm] = useState<'start-other-day' | 'stop' | null>(null);
    const [error, setError] = useState('');

    // Follow the server copy after a refresh.
    useEffect(() => {
        setStatus(session.status || 'NOT_STARTED');
        setCurrent(session.currentNumber || 0);
    }, [session.status, session.currentNumber]);

    const total = session.noOfAppointments;
    const ongoing = status === 'ONGOING';

    const doStart = async () => {
        setBusy(true);
        setError('');
        const res = await startMedicalSession(session.id!);
        setBusy(false);
        setConfirm(null);
        if (!res.success) {
            setError(res.error || 'Failed to start session');
        } else {
            setStatus('ONGOING');
            setCurrent(1);
        }
        router.refresh();
    };

    const doStop = async () => {
        setBusy(true);
        setError('');
        const res = await stopMedicalSession(session.id!);
        setBusy(false);
        setConfirm(null);
        if (!res.success) setError(res.error || 'Failed to stop session');
        else setStatus('STOPPED');
        router.refresh();
    };

    const onStartClick = () => {
        if (session.date !== todayLocal()) setConfirm('start-other-day');
        else doStart();
    };

    const move = React.useCallback(async (direction: 'next' | 'prev') => {
        if (busy) return;
        setBusy(true);
        setError('');
        const res = await changeCurrentNumber(session.id!, direction);
        setBusy(false);
        if (!res.success) {
            setError(res.error || 'Failed to change patient number');
            router.refresh();
        } else if (typeof res.currentNumber === 'number') {
            setCurrent(res.currentNumber);
        }
    }, [busy, session.id, router]);

    // Left and right arrow keys, ignored while typing in a field.
    useEffect(() => {
        if (!ongoing) return;
        const handler = (e: KeyboardEvent) => {
            const t = e.target as HTMLElement | null;
            if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
            if (confirm) return;
            if (e.key === 'ArrowRight') move('next');
            if (e.key === 'ArrowLeft') move('prev');
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [ongoing, move, confirm]);

    const actions =
        status === 'NOT_STARTED' ? (
            <button
                onClick={onStartClick}
                disabled={busy}
                className="flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 transition-colors disabled:opacity-50"
            >
                <PlayIcon /> Start session
            </button>
        ) : status === 'ONGOING' ? (
            <button
                onClick={() => setConfirm('stop')}
                disabled={busy}
                className="flex items-center gap-2 rounded-lg border border-rose-300 px-4 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-800 dark:hover:bg-rose-900/20 transition-colors disabled:opacity-50"
            >
                <StopIcon /> Stop session
            </button>
        ) : null;

    const arrow =
        'flex h-[52px] w-[52px] items-center justify-center rounded-full transition-colors disabled:opacity-40 disabled:cursor-not-allowed';

    return (
        <>
            <div className="fade-in-up">
                <MedicalSessionHeader session={session} status={status} actions={actions} />
            </div>

            {error && (
                <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-500 dark:bg-red-900/20 dark:text-red-400">
                    {error}
                </div>
            )}

            {ongoing ? (
                <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                    <div className="flex items-center justify-between mb-2">
                        <h2 className="text-base font-semibold text-slate-800 dark:text-white">Current patient</h2>
                        <span className="text-sm text-slate-500 dark:text-slate-400">Appointments: {total}</span>
                    </div>
                    <div className="flex items-center justify-center gap-8 py-4">
                        <button
                            onClick={() => move('prev')}
                            disabled={busy || current <= 1}
                            aria-label="Previous patient"
                            className={`${arrow} bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600`}
                        >
                            <ChevronLeft />
                        </button>
                        <div className="min-w-[120px] text-center">
                            <div className="text-6xl font-medium leading-none text-teal-600">{current}</div>
                            <div className="mt-2 text-sm text-slate-500 dark:text-slate-400">of {total}</div>
                        </div>
                        <button
                            onClick={() => move('next')}
                            disabled={busy || current >= total}
                            aria-label="Next patient"
                            className={`${arrow} bg-teal-600 text-white hover:bg-teal-700`}
                        >
                            <ChevronRight />
                        </button>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
                        <div className="h-full bg-teal-600 transition-all" style={{ width: `${Math.min(100, (current / total) * 100)}%` }} />
                    </div>
                    <p className="mt-3 text-center text-xs text-slate-400">Use the arrow buttons, or the left and right arrow keys</p>
                </div>
            ) : status === 'STOPPED' ? (
                <div className="rounded-2xl bg-white p-10 text-center shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700 text-sm text-slate-500 dark:text-slate-400">
                    This session has been stopped. The last patient number was {current}.
                </div>
            ) : (
                <div className="rounded-2xl bg-white p-10 text-center shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700 text-sm text-slate-500 dark:text-slate-400">
                    <div className="mb-2 flex justify-center text-slate-400"><ClockIcon /></div>
                    Start the session to begin calling patients.
                </div>
            )}

            <ConfirmDeleteDialog
                open={confirm === 'stop'}
                isDeleting={busy}
                title="Stop session"
                message="This will end the session. It can't be started again."
                confirmLabel="Stop session"
                busyLabel="Stopping..."
                onConfirm={doStop}
                onCancel={() => setConfirm(null)}
            />
            <ConfirmDeleteDialog
                open={confirm === 'start-other-day'}
                isDeleting={busy}
                title="Start session today?"
                message={`This session is scheduled for ${session.date}, not today. Start it anyway?`}
                confirmLabel="Start session"
                busyLabel="Starting..."
                confirmClassName="bg-teal-600 hover:bg-teal-700"
                onConfirm={doStart}
                onCancel={() => setConfirm(null)}
            />
        </>
    );
}
