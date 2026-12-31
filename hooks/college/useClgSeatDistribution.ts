import { COLLEGE_QUERY_KEYS } from '@/constants/query-keys';
import {
    getClgSeatDistributionBranches,
    getClgSeatDistributionCategories,
    getClgSeatDistributionCourses,
    getClgSeatDistributionInitialData,
    getClgSeatDistributionSemesters,
    saveClgSeatDistribution
} from '@/server/college/CollegeAdmission/Transactions/clgseatdistribution';
import type { ISaveClgSeatDistributionPayload } from '@/types/college/transactions';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export const useClgSeatDistributionInitialData = () => {
    const queryClient = useQueryClient();

    return {
        ...useQuery({
            queryKey: [COLLEGE_QUERY_KEYS.CLG_SEAT_DISTRIBUTION],
            queryFn: async () => getClgSeatDistributionInitialData(),
            staleTime: 0
        }),
        refetchAll: () => {
            return queryClient.invalidateQueries({
                queryKey: [COLLEGE_QUERY_KEYS.CLG_SEAT_DISTRIBUTION]
            });
        }
    };
};

export const useGetClgSeatDistributionCourses = () => {
    return useMutation({
        mutationFn: async (data: { ASMAY_Id: number | string }) => getClgSeatDistributionCourses(data)
    });
};

export const useGetClgSeatDistributionBranches = () => {
    return useMutation({
        mutationFn: async (data: { ASMAY_Id: number | string; AMCO_Id: number | string }) => getClgSeatDistributionBranches(data)
    });
};

export const useGetClgSeatDistributionSemesters = () => {
    return useMutation({
        mutationFn: async (data: { ASMAY_Id: number | string; AMCO_Id: number | string; AMB_Id: number | string }) =>
            getClgSeatDistributionSemesters(data)
    });
};

export const useGetClgSeatDistributionCategories = () => {
    return useMutation({
        mutationFn: async (data: { ASMAY_Id: number | string; AMCO_Id: number | string; AMB_Id: number | string }) =>
            getClgSeatDistributionCategories(data)
    });
};

export const useSaveClgSeatDistribution = () => {
    return useMutation({
        mutationFn: async (data: ISaveClgSeatDistributionPayload) => saveClgSeatDistribution(data)
    });
};
