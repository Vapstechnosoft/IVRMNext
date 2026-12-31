'use server';

import { api } from '@/lib/apiService';
import type { IAttenLoginUserSavePayload } from '@/types/college/transactions';

const BASE_URL = '/Atten_Login_User';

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
 * Initial load data: GET /api/Atten_Login_User/getalldetails
 */
export async function getAttenLoginUserInitialData() {
    try {
        const res = await api.get<any>('clg_admission', `${BASE_URL}/getalldetails`);
        return normalizeResponse(res);
    } catch (error) {
        console.error('[Server] getAttenLoginUserInitialData error:', error);
        return {
            success: false,
            message: typeof error === 'string' ? error : 'Failed to fetch initial data',
            yearlist: [],
            stafflist: [],
            sectionlist: [],
            subjectlist: [],
            saveddata: []
        };
    }
}

/**
 * Course list on Academic Year change: POST /api/Atten_Login_User/get_courses?ASMAY_Id=...
 */
export async function getAttenLoginUserCourses(data: { ASMAY_Id: number }) {
    try {
        const asmayId = Number(data.ASMAY_Id || 0);
        const res = await api.post<any>('clg_admission', `${BASE_URL}/get_courses?ASMAY_Id=${asmayId}`);
        return normalizeResponse(res);
    } catch (error) {
        console.error('[Server] getAttenLoginUserCourses error:', error);
        return {
            success: false,
            message: typeof error === 'string' ? error : 'Failed to fetch courses',
            courselist: []
        };
    }
}

/**
 * Branch list on Course change: POST /api/Atten_Login_User/get_branches?ASMAY_Id=...&AMCO_Id=...
 */
export async function getAttenLoginUserBranches(data: { ASMAY_Id: number; AMCO_Id: number }) {
    try {
        const asmayId = Number(data.ASMAY_Id || 0);
        const amcoId = Number(data.AMCO_Id || 0);
        const res = await api.post<any>('clg_admission', `${BASE_URL}/get_branches?ASMAY_Id=${asmayId}&AMCO_Id=${amcoId}`);
        return normalizeResponse(res);
    } catch (error) {
        console.error('[Server] getAttenLoginUserBranches error:', error);
        return {
            success: false,
            message: typeof error === 'string' ? error : 'Failed to fetch branches',
            branchlist: []
        };
    }
}

/**
 * Semester list on Branch change: POST /api/Atten_Login_User/get_semisters?ASMAY_Id=...&AMCO_Id=...&AMB_Id=...
 */
export async function getAttenLoginUserSemesters(data: { ASMAY_Id: number; AMCO_Id: number; AMB_Id: number }) {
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
        console.error('[Server] getAttenLoginUserSemesters error:', error);
        return {
            success: false,
            message: typeof error === 'string' ? error : 'Failed to fetch semesters',
            semisterlist: []
        };
    }
}

/**
 * Save Attendance Login User mappings: POST /api/Atten_Login_User/savedata
 */
export async function saveAttenLoginUserData(data: IAttenLoginUserSavePayload) {
    try {
        const res = await api.post<any>('clg_admission', `${BASE_URL}/savedata`, data);
        return normalizeResponse(res);
    } catch (error) {
        console.error('[Server] saveAttenLoginUserData error:', error);
        return {
            success: false,
            returnval: undefined,
            message: typeof error === 'string' ? error : 'Failed to save attendance login user data'
        };
    }
}

/**
 * View mapped subjects for a grid record:
 * POST /api/Atten_Login_User/view_subjects?ASMAY_Id=...&AMCO_Id=...&AMB_Id=...&AMSE_Id=...&ACMS_Id=...&ACALU_Id=...
 */
export async function viewAttenLoginUserSubjects(data: Record<string, unknown>) {
    try {
        const params = new URLSearchParams({
            ASMAY_Id: String(Number(data.ASMAY_Id ?? data.asmaY_Id ?? 0)),
            AMCO_Id: String(Number(data.AMCO_Id ?? data.amcO_Id ?? 0)),
            AMB_Id: String(Number(data.AMB_Id ?? data.amB_Id ?? 0)),
            AMSE_Id: String(Number(data.AMSE_Id ?? data.amsE_Id ?? 0)),
            ACMS_Id: String(Number(data.ACMS_Id ?? data.acmS_Id ?? 0)),
            ACALU_Id: String(Number(data.ACALU_Id ?? data.acalU_Id ?? 0))
        });
        const res = await api.post<any>('clg_admission', `${BASE_URL}/view_subjects?${params.toString()}`);
        return normalizeResponse(res);
    } catch (error) {
        console.error('[Server] viewAttenLoginUserSubjects error:', error);
        return {
            success: false,
            message: typeof error === 'string' ? error : 'Failed to fetch mapped subjects',
            subjectlist: []
        };
    }
}

/**
 * Activate / Deactivate mapped subject: POST /api/Atten_Login_User/Deletedetails?ACALD_Id=...
 */
export async function deleteAttenLoginUserDetails(data: Record<string, unknown>) {
    try {
        const acaldId = Number(data.ACALD_Id ?? data.acalD_Id ?? 0);
        const res = await api.post<any>('clg_admission', `${BASE_URL}/Deletedetails?ACALD_Id=${acaldId}`);
        return normalizeResponse(res);
    } catch (error) {
        console.error('[Server] deleteAttenLoginUserDetails error:', error);
        return {
            success: false,
            returnval: false,
            message: typeof error === 'string' ? error : 'Failed to update subject status'
        };
    }
}
