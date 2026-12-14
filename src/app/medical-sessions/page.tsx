import Sidebar from "@/components/Sidebar";
import MedicalSessionsView from "@/components/MedicalSessionsView";
import { getMedicalSessions, getDoctors } from "@/actions/medicalSessions";

export const dynamic = 'force-dynamic';

export default async function MedicalSessionsPage() {
    const [sessionsResult, doctorsResult] = await Promise.all([getMedicalSessions(), getDoctors()]);
    const sessions = sessionsResult.success ? sessionsResult.data : [];
    const doctors = doctorsResult.success ? doctorsResult.data : [];

    return (
        <div className="flex min-h-screen bg-slate-50 font-sans text-slate-900">
            <Sidebar />
            <div className="flex-1 transition-all duration-300 md:ml-20 lg:ml-64">
                <MedicalSessionsView initialSessions={sessions || []} doctors={doctors || []} />
            </div>
        </div>
    );
}
