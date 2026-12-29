'use server';

import { api } from '@/lib/apiService';
import type { IAttenSubjectMaxPeriodSavePayload } from '@/types/college/transactions';

const BASE_URL = '/Atten_Subject_MaxPeriod';

function normalizeResponse(res: any) {
    if (res && typeof res === 'object' && res.data && typeof res.data === 'object' && !Array.isArray(res.data)) {
        return {
            ...res,
            ...res.data
        };
    }
    return res;
}

/**
 * Initial load data: GET /api/Atten_Subject_MaxPeriod/getalldetails
 */
export async function getAttenSubjectMaxPeriodInitialData() {
    try {
        const res = await api.get<any>('clg_admission', `${BASE_URL}/getalldetails`);
        return normalizeResponse(res);
    } catch (error) {
        console.error('[Server] getAttenSubjectMaxPeriodInitialData error:', error);
        return {
            success: false,
            message: typeof error === 'string' ? error : 'Failed to fetch initial data',
            yearlist: [],
            sectionlist: [],
            alldetails: []
        };
    }
}

/**
 * Course list on Academic Year change: POST /api/Atten_Subject_MaxPeriod/get_courses?ASMAY_Id=...
 */
export async function getAttenSubjectMaxPeriodCourses(data: { ASMAY_Id: number }) {
    try {
        const asmayId = Number(data.ASMAY_Id || 0);
        const res = await api.post<any>('clg_admission', `${BASE_URL}/get_courses?ASMAY_Id=${asmayId}`);
        return normalizeResponse(res);
    } catch (error) {
        console.error('[Server] getAttenSubjectMaxPeriodCourses error:', error);
        return {
            success: false,
            message: typeof error === 'string' ? error : 'Failed to fetch courses',
            courselist: []
        };
    }
}

/**
 * Branch list on Course change: POST /api/Atten_Subject_MaxPeriod/get_branches?ASMAY_Id=...&AMCO_Id=...
 */
export async function getAttenSubjectMaxPeriodBranches(data: { ASMAY_Id: number; AMCO_Id: number }) {
    try {
        const asmayId = Number(data.ASMAY_Id || 0);
        const amcoId = Number(data.AMCO_Id || 0);
        const res = await api.post<any>('clg_admission', `${BASE_URL}/get_branches?ASMAY_Id=${asmayId}&AMCO_Id=${amcoId}`);
        return normalizeResponse(res);
    } catch (error) {
        console.error('[Server] getAttenSubjectMaxPeriodBranches error:', error);
        return {
            success: false,
            message: typeof error === 'string' ? error : 'Failed to fetch branches',
            branchlist: []
        };
    }
}

/**
 * Semester list on Branch change: POST /api/Atten_Subject_MaxPeriod/get_semisters?ASMAY_Id=...&AMCO_Id=...&AMB_Id=...
 */
export async function getAttenSubjectMaxPeriodSemesters(data: { ASMAY_Id: number; AMCO_Id: number; AMB_Id: number }) {
    try {
        const asmayId = Number(data.ASMAY_Id || 0);
        const amcoId = Number(data.AMCO_Id || 0);
        const ambId = Number(data.AMB_Id || 0);
        const res = await api.post<any>(
            'clg_admission',
            `${BASE_URL}/get_semisters?ASMAY_Id=${asmayId}&AMCO_Id=${amcoId}&AMB_Id=${ambId}`
        );
        return normalizeResponse(res);
    } catch (error) {
        console.error('[Server] getAttenSubjectMaxPeriodSemesters error:', error);
        return {
            success: false,
            message: typeof error === 'string' ? error : 'Failed to fetch semesters',
            semisterlist: []
        };
    }
}

/**
 * Search subjects & existing max period settings:
 * POST /api/Atten_Subject_MaxPeriod/get_subjects?ASMAY_Id=...&AMCO_Id=...&AMB_Id=...&AMSE_Id=...&ACMS_Id=...
 */
export async function getAttenSubjectMaxPeriodSubjects(data: {
    ASMAY_Id: number;
    AMCO_Id: number;
    AMB_Id: number;
    AMSE_Id: number;
    ACMS_Id: number;
}) {
    try {
        const params = new URLSearchParams({
            ASMAY_Id: String(Number(data.ASMAY_Id || 0)),
            AMCO_Id: String(Number(data.AMCO_Id || 0)),
            AMB_Id: String(Number(data.AMB_Id || 0)),
            AMSE_Id: String(Number(data.AMSE_Id || 0)),
            ACMS_Id: String(Number(data.ACMS_Id || 0))
        });
        const res = await api.post<any>('clg_admission', `${BASE_URL}/get_subjects?${params.toString()}`);
        return normalizeResponse(res);
    } catch (error) {
        console.error('[Server] getAttenSubjectMaxPeriodSubjects error:', error);
        return {
            success: false,
            message: typeof error === 'string' ? error : 'Failed to fetch subjects',
            subjectlist: [],
            saveddata: []
        };
    }
}

/**
 * Save Attendance Subject Max-Period mappings: POST /api/Atten_Subject_MaxPeriod/savedata
 */
export async function saveAttenSubjectMaxPeriodData(data: IAttenSubjectMaxPeriodSavePayload) {
    try {
        const res = await api.post<any>('clg_admission', `${BASE_URL}/savedata`, data);
        return normalizeResponse(res);
    } catch (error) {
        console.error('[Server] saveAttenSubjectMaxPeriodData error:', error);
        return {
            success: false,
            returnval: undefined,
            message: typeof error === 'string' ? error : 'Failed to save attendance subject max period data'
        };
    }
}

/**
 * View mapped subject max periods for a record:
 * POST /api/Atten_Subject_MaxPeriod/showmodaldetails?ASMAY_Id=...&AMCO_Id=...&AMB_Id=...&AMSE_Id=...&ACMS_Id=...
 */
export async function getAttenSubjectMaxPeriodModalDetails(data: Record<string, unknown>) {
    try {
        const params = new URLSearchParams({
            ASMAY_Id: String(Number(data.ASMAY_Id ?? data.asmaY_Id ?? 0)),
            AMCO_Id: String(Number(data.AMCO_Id ?? data.amcO_Id ?? 0)),
            AMB_Id: String(Number(data.AMB_Id ?? data.amB_Id ?? 0)),
            AMSE_Id: String(Number(data.AMSE_Id ?? data.amsE_Id ?? 0)),
            ACMS_Id: String(Number(data.ACMS_Id ?? data.acmS_Id ?? 0))
        });
        const res = await api.post<any>('clg_admission', `${BASE_URL}/showmodaldetails?${params.toString()}`);
        return normalizeResponse(res);
    } catch (error) {
        console.error('[Server] getAttenSubjectMaxPeriodModalDetails error:', error);
        return {
            success: false,
            message: typeof error === 'string' ? error : 'Failed to fetch subject max period details',
            alldetailsshow: []
        };
    }
}

/**
 * Activate / Deactivate subject max period in modal:
 * POST /api/Atten_Subject_MaxPeriod/deactivesem?ACASMP_Id=...
 */
export async function toggleAttenSubjectMaxPeriodStatus(data: Record<string, unknown>) {
    try {
        const acasmpId = Number(data.ACASMP_Id ?? data.acasmP_Id ?? 0);
        const res = await api.post<any>('clg_admission', `${BASE_URL}/deactivesem?ACASMP_Id=${acasmpId}`);
        return normalizeResponse(res);
    } catch (error) {
        console.error('[Server] toggleAttenSubjectMaxPeriodStatus error:', error);
        return {
            success: false,
            returnval: false,
            message: typeof error === 'string' ? error : 'Failed to update status'
        };
    }
}

/**
 * Legacy Deletedetails endpoint wrapper: POST /api/Atten_Subject_MaxPeriod/Deletedetails?ACASMP_Id=...
 */
export async function deleteAttenSubjectMaxPeriodRecord(data: Record<string, unknown>) {
    try {
        const acasmpId = Number(data.ACASMP_Id ?? data.acasmP_Id ?? 0);
        const res = await api.post<any>('clg_admission', `${BASE_URL}/Deletedetails?ACASMP_Id=${acasmpId}`);
        return normalizeResponse(res);
    } catch (error) {
        console.error('[Server] deleteAttenSubjectMaxPeriodRecord error:', error);
        return {
            success: false,
            returnval: false,
            message: typeof error === 'string' ? error : 'Failed to delete record'
        };
    }
}
