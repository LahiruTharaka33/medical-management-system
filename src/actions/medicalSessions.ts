'use server'

import { PrismaClient } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { auth } from '@/auth'

const prisma = new PrismaClient()

export type MedicalSessionData = {
    id?: string
    sessionId: string
    description?: string | null
    doctorId: string
    doctorName?: string
    date: string // YYYY-MM-DD
    startTime: string // HH:mm
    endTime: string // HH:mm
    noOfAppointments: number
    status?: SessionStatus
    currentNumber?: number
}

export type SessionStatus = 'NOT_STARTED' | 'ONGOING' | 'STOPPED'

export type DoctorOption = { id: string; name: string }

const MAX_RANGE_DAYS = 366
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/

async function getCurrentUser() {
    const session = await auth()
    if (!session?.user?.email) {
        throw new Error('Not authenticated')
    }

    const user = await prisma.user.findUnique({
        where: { email: session.user.email },
        select: { id: true, accessGroupId: true, role: true },
    })

    if (!user) {
        throw new Error('User not found')
    }

    return user
}

function isValidDate(value: string) {
    if (!DATE_RE.test(value)) return false
    const d = new Date(`${value}T00:00:00Z`)
    return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value
}

function validateCommon(data: { sessionId: string; description?: string | null; startTime: string; endTime: string; noOfAppointments: number }) {
    if (!data.sessionId?.trim()) return 'Session ID is required'
    if (!data.description?.trim()) return 'Description is required'
    if (!TIME_RE.test(data.startTime) || !TIME_RE.test(data.endTime)) return 'Start time and end time are required'
    if (data.endTime <= data.startTime) return 'End time must be after start time'
    if (!Number.isInteger(data.noOfAppointments) || data.noOfAppointments < 1) {
        return 'No. of appointments must be a whole number of at least 1'
    }
    return null
}

// Every calendar day from `from` to `to`, inclusive.
function datesInRange(from: string, to: string): string[] {
    const dates: string[] = []
    const cur = new Date(`${from}T00:00:00Z`)
    const end = new Date(`${to}T00:00:00Z`)
    while (cur <= end) {
        dates.push(cur.toISOString().slice(0, 10))
        cur.setUTCDate(cur.getUTCDate() + 1)
    }
    return dates
}

async function doctorInGroup(doctorId: string, accessGroupId: string) {
    const doctor = await prisma.user.findUnique({
        where: { id: doctorId },
        select: { accessGroupId: true },
    })
    return !!doctor && doctor.accessGroupId === accessGroupId
}

function toData(s: any): MedicalSessionData {
    return {
        id: s.id,
        sessionId: s.sessionId,
        description: s.description,
        doctorId: s.doctorId,
        doctorName: s.doctor?.name,
        date: s.date,
        startTime: s.startTime,
        endTime: s.endTime,
        noOfAppointments: s.noOfAppointments,
        status: s.status as SessionStatus,
        currentNumber: s.currentNumber,
    }
}

export async function getMedicalSessions() {
    try {
        const user = await getCurrentUser()

        if (!user.accessGroupId) {
            return { success: true, data: [] as MedicalSessionData[] }
        }

        const sessions = await prisma.medicalSession.findMany({
            where: { accessGroupId: user.accessGroupId },
            include: { doctor: { select: { name: true } } },
            orderBy: [{ date: 'desc' }, { startTime: 'asc' }],
        })
        return { success: true, data: sessions.map(toData) }
    } catch (error) {
        console.error('Error fetching medical sessions:', error)
        return { success: false, error: 'Failed to fetch medical sessions' }
    }
}

export async function getMedicalSessionById(id: string) {
    try {
        const user = await getCurrentUser()

        if (!user.accessGroupId) {
            return { success: false, error: 'You do not have permission to view sessions.' }
        }

        const session = await prisma.medicalSession.findUnique({
            where: { id },
            include: { doctor: { select: { name: true } } },
        })

        if (!session) {
            return { success: false, error: 'Session not found' }
        }
        if (session.accessGroupId !== user.accessGroupId) {
            return { success: false, error: 'You do not have permission to view this session' }
        }

        return { success: true, data: toData(session) }
    } catch (error) {
        console.error('Error fetching medical session:', error)
        return { success: false, error: 'Failed to fetch session' }
    }
}

// Doctors = users of the current user's access group.
export async function getDoctors() {
    try {
        const user = await getCurrentUser()

        if (!user.accessGroupId) {
            return { success: true, data: [] as DoctorOption[] }
        }

        const users = await prisma.user.findMany({
            where: { accessGroupId: user.accessGroupId },
            select: { id: true, name: true },
            orderBy: { name: 'asc' },
        })
        return { success: true, data: users }
    } catch (error) {
        console.error('Error fetching doctors:', error)
        return { success: false, error: 'Failed to fetch doctors' }
    }
}

export async function createMedicalSession(data: MedicalSessionData) {
    try {
        const user = await getCurrentUser()

        if (!user.accessGroupId) {
            return { success: false, error: 'You must belong to an Access Group to create a session.' }
        }

        const invalid = validateCommon(data)
        if (invalid) return { success: false, error: invalid }
        if (!isValidDate(data.date)) return { success: false, error: 'A valid date is required' }
        if (!(await doctorInGroup(data.doctorId, user.accessGroupId))) {
            return { success: false, error: 'Selected doctor is not in your access group' }
        }

        const session = await prisma.medicalSession.create({
            data: {
                sessionId: data.sessionId.trim(),
                description: data.description?.trim() || null,
                doctorId: data.doctorId,
                date: data.date,
                startTime: data.startTime,
                endTime: data.endTime,
                noOfAppointments: data.noOfAppointments,
                accessGroupId: user.accessGroupId,
                createdById: user.id,
            },
        })
        revalidatePath('/medical-sessions')
        return { success: true, data: session }
    } catch (error: any) {
        if (error.code === 'P2002') {
            return { success: false, error: 'This Session ID already exists in your access group' }
        }
        console.error('Error creating medical session:', error)
        return { success: false, error: 'Failed to create session' }
    }
}

// One session per calendar day in the range; IDs are "<sessionId>-<YYYY-MM-DD>".
export async function createMultipleMedicalSessions(data: {
    sessionId: string
    description?: string | null
    doctorId: string
    fromDate: string
    toDate: string
    startTime: string
    endTime: string
    noOfAppointments: number
}) {
    try {
        const user = await getCurrentUser()

        if (!user.accessGroupId) {
            return { success: false, error: 'You must belong to an Access Group to create sessions.' }
        }

        const invalid = validateCommon(data)
        if (invalid) return { success: false, error: invalid }
        if (!isValidDate(data.fromDate) || !isValidDate(data.toDate)) {
            return { success: false, error: 'A valid date range is required' }
        }
        if (data.toDate < data.fromDate) {
            return { success: false, error: 'End date must be on or after start date' }
        }

        const dates = datesInRange(data.fromDate, data.toDate)
        if (dates.length > MAX_RANGE_DAYS) {
            return { success: false, error: `Date range cannot exceed ${MAX_RANGE_DAYS} days` }
        }
        if (!(await doctorInGroup(data.doctorId, user.accessGroupId))) {
            return { success: false, error: 'Selected doctor is not in your access group' }
        }

        const baseId = data.sessionId.trim()
        const rows = dates.map((date) => ({
            sessionId: `${baseId}-${date}`,
            description: data.description?.trim() || null,
            doctorId: data.doctorId,
            date,
            startTime: data.startTime,
            endTime: data.endTime,
            noOfAppointments: data.noOfAppointments,
            accessGroupId: user.accessGroupId!,
            createdById: user.id,
        }))

        const existing = await prisma.medicalSession.findMany({
            where: { accessGroupId: user.accessGroupId, sessionId: { in: rows.map((r) => r.sessionId) } },
            select: { sessionId: true },
        })
        if (existing.length > 0) {
            const shown = existing.slice(0, 3).map((e) => e.sessionId).join(', ')
            const more = existing.length > 3 ? ` and ${existing.length - 3} more` : ''
            return { success: false, error: `These Session IDs already exist: ${shown}${more}. Nothing was created.` }
        }

        const result = await prisma.medicalSession.createMany({ data: rows })
        revalidatePath('/medical-sessions')
        return { success: true, count: result.count }
    } catch (error: any) {
        if (error.code === 'P2002') {
            return { success: false, error: 'One of the generated Session IDs already exists in your access group' }
        }
        console.error('Error creating medical sessions:', error)
        return { success: false, error: 'Failed to create sessions' }
    }
}

export async function updateMedicalSession(data: MedicalSessionData) {
    if (!data.id) return { success: false, error: 'Session record ID is required' }
    try {
        const user = await getCurrentUser()

        if (!user.accessGroupId) {
            return { success: false, error: 'You do not have permission to edit sessions.' }
        }

        const existing = await prisma.medicalSession.findUnique({ where: { id: data.id } })
        if (!existing) return { success: false, error: 'Session not found' }
        if (existing.accessGroupId !== user.accessGroupId) {
            return { success: false, error: 'You do not have permission to edit this session' }
        }

        const invalid = validateCommon(data)
        if (invalid) return { success: false, error: invalid }
        if (!isValidDate(data.date)) return { success: false, error: 'A valid date is required' }
        if (!(await doctorInGroup(data.doctorId, user.accessGroupId))) {
            return { success: false, error: 'Selected doctor is not in your access group' }
        }

        if (existing.status === 'ONGOING' && data.noOfAppointments < existing.currentNumber) {
            return { success: false, error: `This session is at patient ${existing.currentNumber}. No. of appointments cannot be lower.` }
        }

        // Session ID is fixed after creation (like NIC on the patients page).
        const session = await prisma.medicalSession.update({
            where: { id: data.id },
            data: {
                description: data.description?.trim() || null,
                doctorId: data.doctorId,
                date: data.date,
                startTime: data.startTime,
                endTime: data.endTime,
                noOfAppointments: data.noOfAppointments,
            },
        })
        revalidatePath('/medical-sessions')
        return { success: true, data: session }
    } catch (error) {
        console.error('Error updating medical session:', error)
        return { success: false, error: 'Failed to update session' }
    }
}

export async function deleteMedicalSession(id: string) {
    try {
        const user = await getCurrentUser()

        if (!user.accessGroupId) {
            return { success: false, error: 'You do not have permission to delete sessions.' }
        }

        const existing = await prisma.medicalSession.findUnique({ where: { id } })
        if (!existing) return { success: false, error: 'Session not found' }
        if (existing.accessGroupId !== user.accessGroupId) {
            return { success: false, error: 'You do not have permission to delete this session' }
        }

        await prisma.medicalSession.delete({ where: { id } })
        revalidatePath('/medical-sessions')
        return { success: true }
    } catch (error) {
        console.error('Error deleting medical session:', error)
        return { success: false, error: 'Failed to delete session' }
    }
}

// Loads a session the current user may change, or an error result.
async function getOwnedSession(id: string) {
    const user = await getCurrentUser()

    if (!user.accessGroupId) {
        return { error: 'You do not have permission to change sessions.' as const }
    }

    const session = await prisma.medicalSession.findUnique({ where: { id } })
    if (!session) return { error: 'Session not found' as const }
    if (session.accessGroupId !== user.accessGroupId) {
        return { error: 'You do not have permission to change this session' as const }
    }
    return { session }
}

// NOT_STARTED -> ONGOING, patient number 1. A stopped session cannot be restarted.
export async function startMedicalSession(id: string) {
    try {
        const found = await getOwnedSession(id)
        if ('error' in found) return { success: false, error: found.error }

        if (found.session.status !== 'NOT_STARTED') {
            return { success: false, error: 'This session has already been started.' }
        }

        const res = await prisma.medicalSession.updateMany({
            where: { id, status: 'NOT_STARTED' },
            data: { status: 'ONGOING', currentNumber: 1 },
        })
        if (res.count === 0) return { success: false, error: 'This session has already been started.' }

        revalidatePath('/medical-sessions')
        revalidatePath(`/medical-sessions/${id}`)
        return { success: true }
    } catch (error) {
        console.error('Error starting medical session:', error)
        return { success: false, error: 'Failed to start session' }
    }
}

// ONGOING -> STOPPED. The current number is kept.
export async function stopMedicalSession(id: string) {
    try {
        const found = await getOwnedSession(id)
        if ('error' in found) return { success: false, error: found.error }

        if (found.session.status !== 'ONGOING') {
            return { success: false, error: 'This session is not ongoing.' }
        }

        const res = await prisma.medicalSession.updateMany({
            where: { id, status: 'ONGOING' },
            data: { status: 'STOPPED' },
        })
        if (res.count === 0) return { success: false, error: 'This session is not ongoing.' }

        revalidatePath('/medical-sessions')
        revalidatePath(`/medical-sessions/${id}`)
        return { success: true }
    } catch (error) {
        console.error('Error stopping medical session:', error)
        return { success: false, error: 'Failed to stop session' }
    }
}

// Moves the current patient number by one, within 1..noOfAppointments, while ONGOING.
export async function changeCurrentNumber(id: string, direction: 'next' | 'prev') {
    try {
        const found = await getOwnedSession(id)
        if ('error' in found) return { success: false, error: found.error }
        const { session } = found

        if (session.status !== 'ONGOING') {
            return { success: false, error: 'This session is not ongoing.' }
        }

        const target = direction === 'next' ? session.currentNumber + 1 : session.currentNumber - 1
        if (target < 1 || target > session.noOfAppointments) {
            return { success: true, currentNumber: session.currentNumber }
        }

        // Only applies if nobody else moved the number in the meantime.
        const res = await prisma.medicalSession.updateMany({
            where: { id, status: 'ONGOING', currentNumber: session.currentNumber },
            data: { currentNumber: target },
        })
        if (res.count === 0) {
            const fresh = await prisma.medicalSession.findUnique({ where: { id }, select: { currentNumber: true } })
            return { success: true, currentNumber: fresh?.currentNumber ?? session.currentNumber }
        }

        revalidatePath(`/medical-sessions/${id}`)
        return { success: true, currentNumber: target }
    } catch (error) {
        console.error('Error changing current number:', error)
        return { success: false, error: 'Failed to change patient number' }
    }
}
