'use server';

import { api } from '@/lib/apiService';
import type { IClgExamStandard, IClgExamStandardApiResponse } from './types';

function extractExamStandard(payload: any): Partial<IClgExamStandard> | null {
    if (!payload) return null;
    let current = payload;

    if (typeof current === 'string') {
        try {
            current = JSON.parse(current);
        } catch {
            return null;
        }
    }

    if (Array.isArray(current)) {
        return current.length > 0 ? current[0] : null;
    }

    if (typeof current !== 'object') return null;

    if (current.exmConfig_Id !== undefined || current.ExmConfig_Id !== undefined) {
        return current;
    }

    const keys = [
        'exmconfig',
        'exmConfig',
        'examstandard',
        'examStandard',
        'examstandardlist',
        'getlist',
        'data'
    ];

    for (const key of keys) {
        const val = current[key];
        if (val !== undefined && val !== null) {
            const nested = extractExamStandard(val);
            if (nested) return nested;
        }
    }

    return null;
}

/**
 * Get Exam Standard configuration details
 * Endpoint: [HttpGet] /api/ClgExamMasterFacade/examstandardGetdetails
 */
export async function getClgExamStandardDetails() {
    try {
        const res: any = await api.get<IClgExamStandardApiResponse>(
            'exam',
            '/ClgExamMasterFacade/examstandardGetdetails'
        );

        const config = extractExamStandard(res);
        console.info('[Clgexamstandard] examstandardGetdetails found:', Boolean(config));
        if (!config) {
            console.info(
                '[Clgexamstandard] empty response preview:',
                JSON.stringify(res)?.slice(0, 500)
            );
        }

        const isFailed = res?.success === false || res?.status === false;
        return {
            success: !isFailed,
            message: res?.message || '',
            data: config
        };
    } catch (error: any) {
        console.error('[Clgexamstandard] examstandardGetdetails error:', error);
        return {
            success: false,
            message:
                typeof error === 'string'
                    ? error
                    : error?.message || 'Failed to load exam standard details',
            data: null
        };
    }
}

/**
 * Save / Update Exam Standard configuration
 * Endpoint: [HttpPost] /api/ClgExamMasterFacade/examstandardsavedetails
 */
export async function saveClgExamStandard(data: IClgExamStandard) {
    try {
        const now = new Date().toISOString();
        const payload: IClgExamStandard = {
            createdDate: data.createdDate || now,
            updatedDate: now,
            exmConfig_Id: Number(data.exmConfig_Id || 0),
            exmConfig_RankingMethod: data.exmConfig_RankingMethod || 'Dense',
            exmConfig_PromotionFlag: Boolean(data.exmConfig_PromotionFlag),
            exmConfig_PassFailRankFlag: Boolean(data.exmConfig_PassFailRankFlag),
            exmConfig_Recordsearchtype: data.exmConfig_Recordsearchtype || '',
            exmConfig_Remarks: data.exmConfig_Remarks || 'General',
            exmConfig_GraceAplFlg: Boolean(data.exmConfig_GraceAplFlg),
            exmConfig_BonusAplFlag: Boolean(data.exmConfig_BonusAplFlag),
            exmConfig_MinAttAplFlag: Boolean(data.exmConfig_MinAttAplFlag),
            exmConfig_MarksMultiply: Boolean(data.exmConfig_MarksMultiply),
            exmConfig_NoOfDecimal: data.exmConfig_EnableFractionFlg
                ? Number(data.exmConfig_NoOfDecimal || 0)
                : 0,
            exmConfig_GroupMarksToResultFlg: Boolean(data.exmConfig_GroupMarksToResultFlg),
            exmConfig_EnableFractionFlg: Boolean(data.exmConfig_EnableFractionFlg),
            exmConfig_EntryDateRestFlg: Boolean(data.exmConfig_EntryDateRestFlg),
            exmConfig_AdmnoColumnDisplay: Boolean(data.exmConfig_AdmnoColumnDisplay),
            exmConfig_RegnoColumnDisplay: Boolean(data.exmConfig_RegnoColumnDisplay),
            exmConfig_RollnoColumnDisplay: Boolean(data.exmConfig_RollnoColumnDisplay),
            exmConfig_RoundoffFlag: Boolean(data.exmConfig_RoundoffFlag),
            exmConfig_NoOfDecimalValues: data.exmConfig_RoundoffFlag
                ? Number(data.exmConfig_NoOfDecimalValues || 0)
                : 0,
            exmConfig_PerRoundoffFlag: Boolean(data.exmConfig_PerRoundoffFlag),
            exmConfig_HallTicketFlg: Boolean(data.exmConfig_HallTicketFlg),
            exmConfig_FailBoldFlg: Boolean(data.exmConfig_FailBoldFlg),
            exmConfig_FailItalicFlg: Boolean(data.exmConfig_FailItalicFlg),
            exmConfig_FailUnderscoreFlg: Boolean(data.exmConfig_FailUnderscoreFlg),
            exmConfig_FailColorFlg: data.exmConfig_FailColorFlg || '',
            exmConfig_AllSubjectAbsentFlg: Boolean(data.exmConfig_AllSubjectAbsentFlg),
            exmConfig_FeeDefaulterDisplayFlg: Boolean(data.exmConfig_FeeDefaulterDisplayFlg),
            exmConfig_AdmNoRegNoRollNo_DefaultFlag:
                data.exmConfig_AdmNoRegNoRollNo_DefaultFlag || 'Admno',
            exmConfig_FailRankFlg: Boolean(data.exmConfig_FailRankFlg),
            exmConfig_ClassRankFlg: Boolean(data.exmConfig_ClassRankFlg),
            exmConfig_SecRankFlg: Boolean(data.exmConfig_SecRankFlg),
            exmConfig_ClassPositionFlg: Boolean(data.exmConfig_ClassPositionFlg),
            exmConfig_SectionPositionFlg: Boolean(data.exmConfig_SectionPositionFlg),
            exmConfig_GroupwiseMarksFlg: Boolean(data.exmConfig_GroupwiseMarksFlg),
            exmConfig_PromSubjRoundoffFlag: Boolean(data.exmConfig_PromSubjRoundoffFlag),
            exmConfig_SubjectwiseSecRankFlg: Boolean(data.exmConfig_SubjectwiseSecRankFlg),
            exmConfig_SubjectwiseClassRankFlg: Boolean(data.exmConfig_SubjectwiseClassRankFlg)
        };

        const res: any = await api.post<IClgExamStandardApiResponse>(
            'exam',
            '/ClgExamMasterFacade/examstandardsavedetails',
            payload
        );

        return {
            success: res?.success !== false && res?.status !== false,
            message: res?.message || '',
            data: (res?.data !== undefined ? res.data : res) as IClgExamStandardApiResponse
        };
    } catch (error: any) {
        console.error('[Clgexamstandard] examstandardsavedetails error:', error);
        return {
            success: false,
            message:
                typeof error === 'string'
                    ? error
                    : error?.message || 'Failed to save exam standard details',
            data: null
        };
    }
}
