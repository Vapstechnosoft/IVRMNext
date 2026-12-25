import {
    getStudentAchievementDetails,
    getStudentAchievementInitialData,
    getStudentNamesByYear
} from '@/server/admission/preadmission/reports/student_achievement_report';
import type { IStudentAchievementReportPayload, IStudentNamesYearPayload } from '@/types/admission/preadmission/student_achievement_report';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export const STUDENT_ACHIEVEMENT_REPORT_QUERY_KEY = ['STUDENT_ACHIEVEMENT_REPORT_INITIAL'] as const;

export const useStudentAchievementInitialData = (pageId = 1) => {
    const queryClient = useQueryClient();

    return {
        ...useQuery({
            queryKey: [...STUDENT_ACHIEVEMENT_REPORT_QUERY_KEY, pageId],
            queryFn: () => getStudentAchievementInitialData(pageId),
            staleTime: 0
        }),
        refetchAll: () =>
            queryClient.invalidateQueries({
                queryKey: STUDENT_ACHIEVEMENT_REPORT_QUERY_KEY
            })
    };
};

export const useGetStudentNamesByYear = () =>
    useMutation({
        mutationFn: (payload: IStudentNamesYearPayload) => getStudentNamesByYear(payload)
    });

export const useGetStudentAchievementDetails = () =>
    useMutation({
        mutationFn: (payload: IStudentAchievementReportPayload) => getStudentAchievementDetails(payload)
    });
