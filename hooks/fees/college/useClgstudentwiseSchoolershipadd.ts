import { COLLEGE_QUERY_KEYS } from '@/constants/query-keys';
import {
    getScholarshipAcademicYears,
    getScholarshipCourses,
    getScholarshipSavedRecords
} from '@/server/fees/college/masters/clgstudentwiseschoolershipadd';
import { useQuery, useQueryClient } from '@tanstack/react-query';

export const useClgScholarshipAcademicYears = () => {
    const queryClient = useQueryClient();

    return {
        ...useQuery({
            queryKey: [COLLEGE_QUERY_KEYS.CLG_STUDENTWISE_SCHOLARSHIP_ACADEMIC_YEARS],
            queryFn: async () => getScholarshipAcademicYears(),
            staleTime: 1000 * 60 * 10
        }),
        refetchAll: () =>
            queryClient.invalidateQueries({
                queryKey: [COLLEGE_QUERY_KEYS.CLG_STUDENTWISE_SCHOLARSHIP_ACADEMIC_YEARS]
            })
    };
};

export const useClgScholarshipCourses = (asmayId?: number) => {
    const queryClient = useQueryClient();

    return {
        ...useQuery({
            queryKey: [COLLEGE_QUERY_KEYS.CLG_STUDENTWISE_SCHOLARSHIP_COURSES, asmayId],
            queryFn: async () => {
                if (!asmayId) return null;
                return getScholarshipCourses(asmayId);
            },
            enabled: !!asmayId,
            staleTime: 1000 * 60 * 5
        }),
        refetchAll: () =>
            queryClient.invalidateQueries({
                queryKey: [COLLEGE_QUERY_KEYS.CLG_STUDENTWISE_SCHOLARSHIP_COURSES, asmayId]
            })
    };
};

export const useClgScholarshipRecords = (asmayId?: number) => {
    const queryClient = useQueryClient();

    return {
        ...useQuery({
            queryKey: [COLLEGE_QUERY_KEYS.CLG_STUDENTWISE_SCHOLARSHIP_RECORDS, asmayId],
            queryFn: async () => {
                if (!asmayId) return null;
                return getScholarshipSavedRecords(asmayId);
            },
            enabled: !!asmayId
        }),
        refetchAll: () =>
            queryClient.invalidateQueries({
                queryKey: [COLLEGE_QUERY_KEYS.CLG_STUDENTWISE_SCHOLARSHIP_RECORDS]
            })
    };
};
