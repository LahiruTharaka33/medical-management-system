import React from 'react';
import { MedicalSessionData } from '@/actions/medicalSessions';

const pill =
    'inline-flex items-center px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-sm font-medium dark:bg-slate-700 dark:text-slate-300';

export default function MedicalSessionHeader({ session }: { session: MedicalSessionData }) {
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
                    <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white mb-2">
                        {title}
                    </h1>

                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                        <span className={`${pill} font-mono`}>Session ID: {session.sessionId}</span>
                        <span className={pill}>Doctor: {session.doctorName || '-'}</span>
                        <span className={pill}>Date: {session.date}</span>
                        <span className={pill}>Start: {session.startTime}</span>
                        <span className={pill}>End: {session.endTime}</span>
                        <span className={pill}>Appointments: {session.noOfAppointments}</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
