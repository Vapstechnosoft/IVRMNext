'use server';

import { api } from '@/lib/apiService';
import type {
    IStudentAchievementInitialData,
    IStudentAchievementReportPayload,
    IStudentAchievementReportResponse,
    IStudentNamesYearPayload,
    IStudentNamesYearResponse
} from '@/types/admission/preadmission/student_achievement_report';

export async function getStudentAchievementInitialData(pageId = 1) {
    const url = `/StudentAchievementReport/getdata/${pageId}`;
    return await api.get<IStudentAchievementInitialData>('admission', url);
}

export async function getStudentNamesByYear(payload: IStudentNamesYearPayload) {
    const url = '/StudentAchievementReport/stdnamesyear';
    return await api.post<IStudentNamesYearResponse>('admission', url, payload);
}

export async function getStudentAchievementDetails(payload: IStudentAchievementReportPayload) {
    const url = '/StudentAchievementReport/Studdetails';
    return await api.post<IStudentAchievementReportResponse>('admission', url, payload);
}
