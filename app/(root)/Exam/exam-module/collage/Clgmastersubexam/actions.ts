'use server';

import { api } from '@/lib/apiService';
import type { IClgMasterSubExamApiResponse } from './types';

function extractSubExamList(payload: any): any[] {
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
        'getlist',
        'subexamlist',
        'subExamList',
        'mastersubexam',
        'masterSubExam',
        'mastersubexamlist',
        'getsubexam',
        'examlist',
        'list',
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
        return extractSubExamList(current.data);
    }

    return [];
}

/**
 * Get all Master Sub-Exam details for grid list
 * Endpoint: [HttpGet] /api/ClgSubjectMasterFacade/getClgmastersubexam
 */
export async function getClgMasterSubExamDetails() {
    try {
        const res: any = await api.get<IClgMasterSubExamApiResponse>(
            'exam',
            '/ClgSubjectMasterFacade/getClgmastersubexam'
        );

        const getlist = extractSubExamList(res);
        console.info('[Clgmastersubexam] getClgmastersubexam count:', getlist.length);
        if (getlist.length === 0) {
            console.info(
                '[Clgmastersubexam] empty response preview:',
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
                getlist
            } as IClgMasterSubExamApiResponse
        };
    } catch (error: any) {
        console.error('[Clgmastersubexam] getClgmastersubexam error:', error);
        return {
            success: false,
            message:
                typeof error === 'string'
                    ? error
                    : error?.message || 'Failed to load master sub-exams',
            data: null
        };
    }
}

/**
 * Save / Update Master Sub-Exam
 * Endpoint: [HttpPost] /api/ClgSubjectMasterFacade/Clgmastersubexamsavedetails
 */
export async function saveClgMasterSubExam(data: {
    emsE_Id: number;
    emsE_SubExamName: string;
    emsE_SubExamCode: string;
}) {
    try {
        const payload = {
            emsE_Id: Number(data.emsE_Id || 0),
            emsE_SubExamName: data.emsE_SubExamName,
            emsE_SubExamCode: data.emsE_SubExamCode
        };

        const res: any = await api.post<IClgMasterSubExamApiResponse>(
            'exam',
            '/ClgSubjectMasterFacade/Clgmastersubexamsavedetails',
            payload
        );

        return {
            success: res?.success !== false && res?.status !== false,
            message: res?.message || '',
            data: (res?.data !== undefined ? res.data : res) as IClgMasterSubExamApiResponse
        };
    } catch (error: any) {
        console.error('[Clgmastersubexam] Clgmastersubexamsavedetails error:', error);
        return {
            success: false,
            message:
                typeof error === 'string'
                    ? error
                    : error?.message || 'Failed to save master sub-exam',
            data: null
        };
    }
}

/**
 * Activate / Deactivate Master Sub-Exam
 * Endpoint: [HttpPost] /api/ClgSubjectMasterFacade/deactivate
 */
export async function deactivateClgMasterSubExam(emsE_Id: number) {
    try {
        const res: any = await api.post<IClgMasterSubExamApiResponse>(
            'exam',
            '/ClgSubjectMasterFacade/deactivate',
            { emsE_Id: Number(emsE_Id) }
        );
        return {
            success: res?.success !== false && res?.status !== false,
            message: res?.message || '',
            data: (res?.data !== undefined ? res.data : res) as IClgMasterSubExamApiResponse
        };
    } catch (error: any) {
        return {
            success: false,
            message:
                typeof error === 'string'
                    ? error
                    : error?.message || 'Failed to update sub-exam status',
            data: null
        };
    }
}

/**
 * Validate and save sub-exam order
 * Endpoint: [HttpPost] /api/ClgSubjectMasterFacade/validateordernumber
 */
export async function saveClgMasterSubExamOrder(subexamDTO: any[]) {
    try {
        const res: any = await api.post<IClgMasterSubExamApiResponse>(
            'exam',
            '/ClgSubjectMasterFacade/validateordernumber',
            { subexamDTO }
        );
        return {
            success: res?.success !== false && res?.status !== false,
            message: res?.message || '',
            data: (res?.data !== undefined ? res.data : res) as IClgMasterSubExamApiResponse
        };
    } catch (error: any) {
        return {
            success: false,
            message:
                typeof error === 'string'
                    ? error
                    : error?.message || 'Failed to update sub-exam order',
            data: null
        };
    }
}
