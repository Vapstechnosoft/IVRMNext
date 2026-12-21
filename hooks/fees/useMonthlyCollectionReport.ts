import { FEES_QUERY_KEYS } from '@/constants/query-keys';
import {
    getGroupsByCustomGroupForMonthly,
    getMonthlyCollectionDetails,
    getMonthlyCollectionRegNoName,
    getMonthlyCollectionReport
} from '@/server/fees/reports/fee_monthly_collection_report';
import type {
    IMonthlyCollectionGetGroupsRequest,
    IMonthlyCollectionGetRegNoNameRequest,
    IMonthlyCollectionReportRequest
} from '@/types/fees/reports/monthly_collection_report';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export const useMonthlyCollectionDetails = (reporttype: string, enabled = true) => {
    const queryClient = useQueryClient();

    return {
        ...useQuery({
            queryKey: [FEES_QUERY_KEYS.FEE_MONTHLY_COLLECTION_DETAILS, reporttype],
            queryFn: async () => getMonthlyCollectionDetails({ reporttype }),
            enabled: enabled && Boolean(reporttype),
            staleTime: 0
        }),
        refetchAll: () => {
            return queryClient.invalidateQueries({
                queryKey: [FEES_QUERY_KEYS.FEE_MONTHLY_COLLECTION_DETAILS]
            });
        }
    };
};

export const useMonthlyCollectionRegNoName = () => {
    return useMutation({
        mutationFn: async (payload: IMonthlyCollectionGetRegNoNameRequest) => getMonthlyCollectionRegNoName(payload)
    });
};

export const useMonthlyCollectionGroupsByCustom = () => {
    return useMutation({
        mutationFn: async (payload: IMonthlyCollectionGetGroupsRequest) => getGroupsByCustomGroupForMonthly(payload)
    });
};

export const useMonthlyCollectionReport = () => {
    return useMutation({
        mutationFn: async (payload: IMonthlyCollectionReportRequest) => getMonthlyCollectionReport(payload)
    });
};
