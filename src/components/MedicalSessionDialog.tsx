'use client';

import React, { useState, useEffect } from 'react';
import { MedicalSessionData, DoctorOption } from '@/actions/medicalSessions';

export type MultipleSessionsInput = {
    sessionId: string;
    description?: string | null;
    doctorId: string;
    fromDate: string;
    toDate: string;
    startTime: string;
    endTime: string;
    noOfAppointments: number;
};

type MedicalSessionDialogProps = {
    open: boolean;
    onClose: () => void;
    session?: MedicalSessionData | null;
    doctors: DoctorOption[];
    onSaveSingle: (data: MedicalSessionData) => Promise<void>;
    onSaveMultiple: (data: MultipleSessionsInput) => Promise<void>;
};

type Mode = 'single' | 'multiple';

const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white';
const labelClass = 'mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300';

const empty = {
    sessionId: '',
    description: '',
    doctorId: '',
    date: '',
    fromDate: '',
    toDate: '',
    startTime: '',
    endTime: '',
    noOfAppointments: '',
};

function countDays(from: string, to: string) {
    if (!from || !to || to < from) return 0;
    const ms = new Date(`${to}T00:00:00Z`).getTime() - new Date(`${from}T00:00:00Z`).getTime();
    return Math.round(ms / 86400000) + 1;
}

const MedicalSessionDialog = ({ open, onClose, session, doctors, onSaveSingle, onSaveMultiple }: MedicalSessionDialogProps) => {
    const [form, setForm] = useState(empty);
    const [mode, setMode] = useState<Mode | ''>('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (session) {
            setForm({
                sessionId: session.sessionId,
                description: session.description || '',
                doctorId: session.doctorId,
                date: session.date,
                fromDate: '',
                toDate: '',
                startTime: session.startTime,
                endTime: session.endTime,
                noOfAppointments: String(session.noOfAppointments),
            });
            setMode('single');
        } else {
            setForm(empty);
            setMode('');
        }
        setError('');
    }, [session, open]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!mode) {
            setError('Please select Single Session or Multiple Sessions.');
            return;
        }
        setLoading(true);
        setError('');
        try {
            const noOfAppointments = parseInt(form.noOfAppointments, 10);
            if (mode === 'single') {
                await onSaveSingle({
                    id: session?.id,
                    sessionId: form.sessionId,
                    description: form.description,
                    doctorId: form.doctorId,
                    date: form.date,
                    startTime: form.startTime,
                    endTime: form.endTime,
                    noOfAppointments,
                });
            } else {
                await onSaveMultiple({
                    sessionId: form.sessionId,
                    description: form.description,
                    doctorId: form.doctorId,
                    fromDate: form.fromDate,
                    toDate: form.toDate,
                    startTime: form.startTime,
                    endTime: form.endTime,
                    noOfAppointments,
                });
            }
            onClose();
        } catch (err: any) {
            setError(err.message || 'Failed to save session.');
        } finally {
            setLoading(false);
        }
    };

    if (!open) return null;

    const days = countDays(form.fromDate, form.toDate);
    const rangeInvalid = !!form.fromDate && !!form.toDate && form.toDate < form.fromDate;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overflow-x-hidden bg-slate-900/50 backdrop-blur-sm p-4 md:p-0">
            <div className="relative w-full max-w-md lg:max-w-lg rounded-2xl bg-white shadow-2xl dark:bg-slate-800 transition-all transform scale-100 max-h-[95vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-700">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                        {session ? 'Edit Session' : 'Create Session'}
                    </h3>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-500 dark:hover:text-slate-300">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" x2="6" y1="6" y2="18" /><line x1="6" x2="18" y1="6" y2="18" /></svg>
                    </button>
                </div>

                {/* Body */}
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {error && (
                        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-500 dark:bg-red-900/20 dark:text-red-400">
                            {error}
                        </div>
                    )}

                    <div>
                        <label className={labelClass}>Session ID</label>
                        <input
                            type="text"
                            name="sessionId"
                            required
                            value={form.sessionId}
                            onChange={handleChange}
                            disabled={!!session}
                            className={`${inputClass} ${session ? 'opacity-50 cursor-not-allowed bg-slate-100 dark:bg-slate-800' : ''}`}
                            placeholder="e.g. S100"
                        />
                        {mode === 'multiple' && form.sessionId.trim() && (
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                Each session ID will be {form.sessionId.trim()}-YYYY-MM-DD (the session date).
                            </p>
                        )}
                    </div>

                    <div>
                        <label className={labelClass}>Description</label>
                        <textarea
                            name="description"
                            required
                            rows={2}
                            value={form.description}
                            onChange={handleChange}
                            className={inputClass}
                        />
                    </div>

                    <div>
                        <label className={labelClass}>Assigned Doctor</label>
                        <select
                            name="doctorId"
                            required
                            value={form.doctorId}
                            onChange={handleChange}
                            className={inputClass}
                        >
                            <option value="" disabled>Select a doctor</option>
                            {doctors.map((d) => (
                                <option key={d.id} value={d.id}>{d.name}</option>
                            ))}
                        </select>
                    </div>

                    {!session && (
                        <div>
                            <label className={labelClass}>Session Type</label>
                            <div className="flex gap-6">
                                {([
                                    ['single', 'Single Session'],
                                    ['multiple', 'Multiple Sessions'],
                                ] as [Mode, string][]).map(([value, label]) => (
                                    <label key={value} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                                        <input
                                            type="radio"
                                            name="mode"
                                            value={value}
                                            checked={mode === value}
                                            onChange={() => setMode(value)}
                                            className="h-4 w-4 accent-teal-600"
                                        />
                                        {label}
                                    </label>
                                ))}
                            </div>
                        </div>
                    )}

                    {mode === 'single' && (
                        <div>
                            <label className={labelClass}>Date</label>
                            <input type="date" name="date" required value={form.date} onChange={handleChange} className={inputClass} />
                        </div>
                    )}

                    {mode === 'multiple' && (
                        <div>
                            <label className={labelClass}>Date Range</label>
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <div>
                                    <span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">From</span>
                                    <input type="date" name="fromDate" required value={form.fromDate} onChange={handleChange} className={inputClass} />
                                </div>
                                <div>
                                    <span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">To</span>
                                    <input type="date" name="toDate" required min={form.fromDate || undefined} value={form.toDate} onChange={handleChange} className={inputClass} />
                                </div>
                            </div>
                            {rangeInvalid && (
                                <p className="mt-1 text-xs text-red-500">End date must be on or after the start date.</p>
                            )}
                            {days > 0 && (
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                    {days} session{days === 1 ? '' : 's'} will be created (every calendar day).
                                </p>
                            )}
                        </div>
                    )}

                    {mode && (
                        <>
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <div>
                                    <label className={labelClass}>Start Time</label>
                                    <input type="time" name="startTime" required value={form.startTime} onChange={handleChange} className={inputClass} />
                                </div>
                                <div>
                                    <label className={labelClass}>End Time</label>
                                    <input type="time" name="endTime" required value={form.endTime} onChange={handleChange} className={inputClass} />
                                </div>
                            </div>

                            <div>
                                <label className={labelClass}>No of Appointments</label>
                                <input
                                    type="number"
                                    name="noOfAppointments"
                                    required
                                    min={1}
                                    step={1}
                                    value={form.noOfAppointments}
                                    onChange={handleChange}
                                    className={inputClass}
                                />
                            </div>
                        </>
                    )}

                    <div className="flex justify-end gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                        >
                            Cancel
                        </button>
                        {mode && (
                            <button
                                type="submit"
                                disabled={loading || rangeInvalid}
                                className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:opacity-50"
                            >
                                {loading ? 'Saving...' : mode === 'multiple' ? 'Create Sessions' : 'Save Session'}
                            </button>
                        )}
                    </div>
                </form>
            </div>
        </div>
    );
};

export default MedicalSessionDialog;
