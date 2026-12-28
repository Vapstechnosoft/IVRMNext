'use server';

import { api } from '@/lib/apiService';
import type { IClgExamMasterApiResponse } from './types';

function extractExamList(payload: any): any[] {
    if (!payload) return [];
    let current = payload;

    if (typeof current === 'string') {
        try {
            current = JSON.parse(current);
        } catch {
            return [];
        }
    }

    if (Array.isArray(current)) return current;
    if (typeof current !== 'object') return [];

    const keys = [
        'exammastername',
        'ExamMasterName',
        'examMasterName',
        'examlist',
        'examList',
        'griddata',
        '$values'
    ];

    for (const key of keys) {
        const val = current[key];
        if (Array.isArray(val)) return val;
        if (val && typeof val === 'object' && Array.isArray(val.$values)) {
            return val.$values;
        }
    }

    if (current.data !== undefined && current.data !== null) {
        return extractExamList(current.data);
    }

    return [];
}

/**
 * Get all Exam Master details for grid list
 * Endpoint: [HttpGet] /api/ClgExamMasterFacade/clgexammasterGetdetails
 */
export async function getClgExamMasterDetails() {
    try {
        const res: any = await api.get<IClgExamMasterApiResponse>(
            'exam',
            '/ClgExamMasterFacade/clgexammasterGetdetails'
        );

        const exammastername = extractExamList(res);
        console.info('[ClgExamMaster] clgexammasterGetdetails count:', exammastername.length);
        if (exammastername.length === 0) {
            console.info(
                '[ClgExamMaster] empty response preview:',
                JSON.stringify(res)?.slice(0, 500)
            );
        }

        const isFailed = res?.success === false || res?.status === false;
        return {
            success: !isFailed,
            message: res?.message || '',
            data: {
                ...(typeof res?.data === 'object' && res?.data !== null && !Array.isArray(res.data)
                    ? res.data
                    : {}),
                exammastername
            } as IClgExamMasterApiResponse
        };
    } catch (error: any) {
        console.error('[ClgExamMaster] clgexammasterGetdetails error:', error);
        return {
            success: false,
            message:
                typeof error === 'string'
                    ? error
                    : error?.message || 'Failed to load college exam master details',
            data: null
        };
    }
}

/**
 * Save / Update Exam Master
 * Endpoint: [HttpPost] /api/ClgExamMasterFacade/clgexammastersavedetails
 */
export async function saveClgExamMaster(data: {
    emE_Id: number;
    emE_ExamName: string;
    emE_ExamCode: string;
    emE_IVRSExamName: string;
    emE_ExamDescription: string;
    emE_FinalExamFlag: boolean;
}) {
    try {
        const payload = {
            emE_Id: Number(data.emE_Id || 0),
            emE_ExamName: data.emE_ExamName,
            emE_ExamCode: data.emE_ExamCode,
            emE_IVRSExamName: data.emE_IVRSExamName,
            emE_ExamDescription: data.emE_ExamDescription || '',
            emE_FinalExamFlag: Boolean(data.emE_FinalExamFlag)
        };
        const res: any = await api.post<IClgExamMasterApiResponse>(
            'exam',
            '/ClgExamMasterFacade/clgexammastersavedetails',
            payload
        );
        return {
            success: res?.success !== false && res?.status !== false,
            message: res?.message || '',
            data: (res?.data !== undefined ? res.data : res) as IClgExamMasterApiResponse
        };
    } catch (error: any) {
        return {
            success: false,
            message: error?.message || 'Failed to save exam master record',
            data: null
        };
    }
}

/**
 * Edit Exam Master details
 * Endpoint: ClgExamMasterFacade/editdetails/{id}
 */
export async function editClgExamMaster(id: number) {
    try {
        const res: any = await api.get<IClgExamMasterApiResponse>(
            'exam',
            `/ClgExamMasterFacade/editdetails/${id}`
        );
        return {
            success: res?.success !== false && res?.status !== false,
            message: res?.message || '',
            data: (res?.data !== undefined ? res.data : res) as IClgExamMasterApiResponse
        };
    } catch (error: any) {
        return {
            success: false,
            message: error?.message || 'Failed to fetch record for editing',
            data: null
        };
    }
}

/**
 * Activate / Deactivate Exam Master
 * Endpoint: [HttpPost] /api/ClgExamMasterFacade/deactivate
 */
export async function deactivateClgExamMaster(emE_Id: number) {
    try {
        const res: any = await api.post<IClgExamMasterApiResponse>(
            'exam',
            '/ClgExamMasterFacade/deactivate',
            { emE_Id: Number(emE_Id) }
        );
        return {
            success: res?.success !== false && res?.status !== false,
            message: res?.message || '',
            data: (res?.data !== undefined ? res.data : res) as IClgExamMasterApiResponse
        };
    } catch (error: any) {
        return {
            success: false,
            message: error?.message || 'Failed to update exam status',
            data: null
        };
    }
}

/**
 * Validate and save exam order
 * Endpoint: ClgExamMasterFacade/validateordernumber
 */
export async function saveClgExamMasterOrder(examDTO: any[]) {
    try {
        const res: any = await api.post<IClgExamMasterApiResponse>(
            'exam',
            '/ClgExamMasterFacade/validateordernumber',
            { examDTO }
        );
        return {
            success: res?.success !== false && res?.status !== false,
            message: res?.message || '',
            data: (res?.data !== undefined ? res.data : res) as IClgExamMasterApiResponse
        };
    } catch (error: any) {
        return {
            success: false,
            message: error?.message || 'Failed to update exam order',
            data: null
        };
    }
}
