import React from 'react';
import Link from 'next/link';
import Sidebar from "@/components/Sidebar";
import MedicalSessionHeader from "@/components/MedicalSessionHeader";
import { getMedicalSessionById } from "@/actions/medicalSessions";

const ChevronLeftIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
);

export const dynamic = 'force-dynamic';

export default async function MedicalSessionPreviewPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    const result = await getMedicalSessionById(id);

    if (!result.success || !result.data) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-50">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-slate-800 mb-2">Session Not Found</h1>
                    <p className="text-slate-500 mb-4">{result.error || "The requested session could not be found."}</p>
                    <Link href="/medical-sessions" className="text-teal-600 hover:underline">
                        Back to List
                    </Link>
                </div>
            </div>
        );
    }

    const session = result.data;

    return (
        <div className="flex min-h-screen bg-slate-50 font-sans text-slate-900">
            <Sidebar />
            <div className="flex-1 transition-all duration-300 md:ml-20 lg:ml-64">
                <div className="min-h-screen bg-slate-50 dark:bg-slate-900 transition-colors p-8">
                    {/* Navigation */}
                    <Link
                        href="/medical-sessions"
                        className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-teal-600 transition-colors mb-6 group"
                    >
                        <span className="p-1 rounded-full bg-white dark:bg-slate-800 shadow-sm ring-1 ring-slate-200 dark:ring-slate-700 group-hover:ring-teal-500 transition-all">
                            <ChevronLeftIcon />
                        </span>
                        Back to Medical Sessions
                    </Link>

                    {/* Header */}
                    <div className="fade-in-up">
                        <MedicalSessionHeader session={session} />
                    </div>

                    {/* Content area: session functions will be added here later */}
                    <div className="rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 p-10 text-center text-sm text-slate-400">
                        Session details and functions will appear here.
                    </div>
                </div>
            </div>
        </div>
    );
}
