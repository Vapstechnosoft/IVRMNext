'use server';

import { api } from '@/lib/apiService';
import type {
    IClgExamSubjectWizardInitialData,
    IClgExamSubjectWizardSavePayload
} from './types';

function extractList(payload: any, keys: string[]): any[] {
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

    const objKeys = Object.keys(current);
    for (const key of keys) {
        const matchedKey =
            objKeys.find((k) => k === key) ||
            objKeys.find((k) => k.toLowerCase() === key.toLowerCase());
        const val = matchedKey ? current[matchedKey] : undefined;
        if (Array.isArray(val)) return val;
        if (val && typeof val === 'object' && Array.isArray(val.$values)) {
            return val.$values;
        }
    }

    if (current.data !== undefined && current.data !== null) {
        return extractList(current.data, keys);
    }

    return [];
}

/**
 * Fetch main details (courses, grades, exams, subjects, grid list, and fallback dropdown lists)
 * Endpoint: [HttpGet] /api/ClgExamSubjectWizard/Getdetailsclg
 */
export async function getClgExamSubjectWizardDetails() {
    try {
        const res: any = await api.get<any>('exam', '/ClgExamSubjectWizard/Getdetailsclg');
        const rawData = res?.data !== undefined ? res.data : res;
        const isFailed = res?.success === false || res?.status === false;

        const data: IClgExamSubjectWizardInitialData = {
            courseslist: extractList(rawData, ['courseslist', 'courselist', 'courses']),
            branchlist: extractList(rawData, ['branchlist', 'branches']),
            semisters: extractList(rawData, ['semisters', 'semesters', 'semesterlist']),
            subjectshemalist: extractList(rawData, ['subjectshemalist', 'subjectschemelist', 'subjectscheme']),
            schmetypelist: extractList(rawData, ['schmetypelist', 'schemetypelist', 'schemetype']),
            gradelist: extractList(rawData, ['gradelist', 'grades']),
            examlist: extractList(rawData, ['examlist', 'exams']),
            subjectlist: extractList(rawData, ['subjectlist', 'subjects']),
            scheme_exams: extractList(rawData, ['scheme_exams', 'griddata', 'getlist'])
        };

        console.info('[ClgExamSubjectWizard] Getdetails counts:', {
            courses: data.courseslist.length,
            branches: data.branchlist.length,
            semesters: data.semisters.length,
            schemes: data.subjectshemalist.length,
            schemeTypes: data.schmetypelist.length,
            grades: data.gradelist.length,
            exams: data.examlist.length,
            subjects: data.subjectlist.length,
            gridRows: data.scheme_exams.length
        });
        if (
            data.courseslist.length === 0 &&
            data.gradelist.length === 0 &&
            data.examlist.length === 0
        ) {
            console.info(
                '[ClgExamSubjectWizard] empty Getdetails preview:',
                JSON.stringify(res)?.slice(0, 600)
            );
        }

        return {
            success: !isFailed,
            message: res?.message || '',
            data
        };
    } catch (error: any) {
        console.error('[ClgExamSubjectWizard] Getdetails error:', error);
        return {
            success: false,
            message:
                typeof error === 'string'
                    ? error
                    : error?.message || 'Failed to load exam subject wizard details',
            data: null
        };
    }
}

/**
 * Onload GET: /api/ClgExamSubjectWizard/getbranchclg
 */
export async function getClgWizardBranches() {
    try {
        const res: any = await api.get<any>('exam', '/ClgExamSubjectWizard/getbranchclg');
        return {
            success: res?.success !== false && res?.status !== false,
            data: extractList(res, ['branchlist', 'branches', 'getlist', 'list'])
        };
    } catch (error: any) {
        console.error('[ClgExamSubjectWizard] getbranch error:', error);
        return { success: false, data: [] };
    }
}

/**
 * Onload GET: /api/ClgExamSubjectWizard/getsemesterclg
 */
export async function getClgWizardSemesters() {
    try {
        const res: any = await api.get<any>('exam', '/ClgExamSubjectWizard/getsemesterclg');
        return {
            success: res?.success !== false && res?.status !== false,
            data: extractList(res, ['semisters', 'semesters', 'semesterlist', 'getlist', 'list'])
        };
    } catch (error: any) {
        console.error('[ClgExamSubjectWizard] getsemester error:', error);
        return { success: false, data: [] };
    }
}

/**
 * Onload GET: /api/ClgExamSubjectWizard/getsubjectschemeclg
 */
export async function getClgWizardSubjectSchemes() {
    try {
        const res: any = await api.get<any>('exam', '/ClgExamSubjectWizard/getsubjectschemeclg');
        return {
            success: res?.success !== false && res?.status !== false,
            data: extractList(res, [
                'subjectshemalist',
                'subjectschemelist',
                'subjectscheme',
                'getlist',
                'list'
            ])
        };
    } catch (error: any) {
        console.error('[ClgExamSubjectWizard] getsubjectscheme error:', error);
        return { success: false, data: [] };
    }
}

/**
 * Onload GET: /api/ClgExamSubjectWizard/getsubjectschemetypeclg
 */
export async function getClgWizardSchemeTypes() {
    try {
        const res: any = await api.get<any>('exam', '/ClgExamSubjectWizard/getsubjectschemetypeclg');
        return {
            success: res?.success !== false && res?.status !== false,
            data: extractList(res, ['schmetypelist', 'schemetypelist', 'schemetype', 'getlist', 'list'])
        };
    } catch (error: any) {
        console.error('[ClgExamSubjectWizard] getsubjectschemetype error:', error);
        return { success: false, data: [] };
    }
}

/**
 * Onload GET: /api/ClgExamSubjectWizard/getsubjectgroupclg
 */
export async function getClgWizardSubjectGroups() {
    try {
        const res: any = await api.get<any>('exam', '/ClgExamSubjectWizard/getsubjectgroupclg');
        return {
            success: res?.success !== false && res?.status !== false,
            data: extractList(res, ['subjectgrplist', 'subjectgrouplist', 'examlist', 'getlist', 'list'])
        };
    } catch (error: any) {
        console.error('[ClgExamSubjectWizard] getsubjectgroupclg error:', error);
        return { success: false, data: [] };
    }
}

/**
 * Save / Update Exam Subject Wizard mapping
 * Endpoint: [HttpPost] /api/ClgExamSubjectWizard/savedetailsclg
 */
export async function saveClgExamSubjectWizard(payload: IClgExamSubjectWizardSavePayload) {
    try {
        const res: any = await api.post<any>(
            'exam',
            '/ClgExamSubjectWizard/savedetailsclg',
            payload
        );

        return {
            success: res?.success !== false && res?.status !== false,
            message: res?.message || '',
            data: res?.data !== undefined ? res.data : res
        };
    } catch (error: any) {
        console.error('[ClgExamSubjectWizard] savedetails error:', error);
        return {
            success: false,
            message:
                typeof error === 'string'
                    ? error
                    : error?.message || 'Failed to save exam subject wizard details',
            data: null
        };
    }
}

/**
 * Activate / Deactivate Exam Subject Wizard record
 * Endpoint: [HttpPost] /api/ClgExamSubjectWizard/deactivate
 */
export async function deactivateClgExamSubjectWizard(ECYSE_Id: number) {
    try {
        const res: any = await api.post<any>(
            'exam',
            '/ClgExamSubjectWizard/deactivate',
            { ECYSE_Id: Number(ECYSE_Id) }
        );

        return {
            success: res?.success !== false && res?.status !== false,
            message: res?.message || '',
            data: res?.data !== undefined ? res.data : res
        };
    } catch (error: any) {
        console.error('[ClgExamSubjectWizard] deactivate error:', error);
        return {
            success: false,
            message:
                typeof error === 'string'
                    ? error
                    : error?.message || 'Failed to update status',
            data: null
        };
    }
}
