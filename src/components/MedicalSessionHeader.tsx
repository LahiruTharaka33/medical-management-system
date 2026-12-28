import React from 'react';
import { MedicalSessionData, SessionStatus } from '@/actions/medicalSessions';

const pill =
    'inline-flex items-center px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-sm font-medium dark:bg-slate-700 dark:text-slate-300';

export function StatusBadge({ status }: { status: SessionStatus }) {
    if (status === 'ONGOING') {
        return (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-sm font-medium ring-1 ring-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:ring-emerald-800">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                Ongoing
            </span>
        );
    }
    const label = status === 'STOPPED' ? 'Stopped' : 'Not started';
    return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-500 text-sm font-medium dark:bg-slate-700 dark:text-slate-400">
            <span className="h-2 w-2 rounded-full bg-slate-400" />
            {label}
        </span>
    );
}

export default function MedicalSessionHeader({
    session,
    status,
    actions,
}: {
    session: MedicalSessionData;
    status: SessionStatus;
    actions?: React.ReactNode;
}) {
    // Older sessions may have no description; fall back to the Session ID.
    const title = session.description?.trim() || session.sessionId;

    return (
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm ring-1 ring-slate-200 dark:ring-slate-700 p-4 lg:p-6 mb-8">
            <div className="flex flex-col md:flex-row items-center gap-6">
                {/* Avatar */}
                <div className="h-16 w-16 lg:h-24 lg:w-24 rounded-full bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center shadow-lg ring-4 ring-teal-50 dark:ring-teal-900/50">
                    <span className="text-xl lg:text-3xl font-bold text-white">
                        {title.charAt(0).toUpperCase()}
                    </span>
                </div>

                {/* Info */}
                <div className="flex-1 text-center md:text-left">
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-2">
                        <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">
                            {title}
                        </h1>
                        <StatusBadge status={status} />
                    </div>

                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                        <span className={`${pill} font-mono`}>Session ID: {session.sessionId}</span>
                        <span className={pill}>Doctor: {session.doctorName || '-'}</span>
                        <span className={pill}>Date: {session.date}</span>
                        <span className={pill}>Start: {session.startTime}</span>
                        <span className={pill}>End: {session.endTime}</span>
                        <span className={pill}>Appointments: {session.noOfAppointments}</span>
                    </div>
                </div>

                {actions && <div className="shrink-0">{actions}</div>}
            </div>
        </div>
    );
}
