'use client';

import { useMonthlyCollectionDetails } from '@/hooks/fees/useMonthlyCollectionReport';
import { feeReceiptLogo } from '@/hooks/fees/useReports';
import { useFeeMasterConfiguration } from '@/hooks/fees/useTrasactions';
import type {
    IMonthlyCollectionCustomGroupItem,
    IMonthlyCollectionFeeGroupItem,
    IMonthlyCollectionReportHead,
    IMonthlyCollectionReportRow,
    IMonthlyCollectionStudentItem,
    IMonthlyCollectionTermItem
} from '@/types/fees/reports/monthly_collection_report';
import { useEffect, useMemo, useState } from 'react';
import { getMonthColumnHeaders } from './_components/columns';
import { MonthlyCollectionForm } from './_components/monthly-collection-form';
import { MonthlyCollectionTable } from './_components/monthly-collection-table';

export default function FeeMonthlyCollectionReportPage() {
    const [reportRows, setReportRows] = useState<IMonthlyCollectionReportRow[]>([]);
    const [reportHeads, setReportHeads] = useState<IMonthlyCollectionReportHead[]>([]);
    const [dateRange, setDateRange] = useState<{ fromDate: string; toDate: string }>({ fromDate: '', toDate: '' });
    const [isReportLoading, setIsReportLoading] = useState(false);

    const [logoUrl, setLogoUrl] = useState('');
    const [userName, setUserName] = useState('');
    const [copyrightText, setCopyrightText] = useState('');
    const [localGroupOrTerm, setLocalGroupOrTerm] = useState<'T' | 'G' | null>(null);

    const { data: masterConfiguration } = useFeeMasterConfiguration();
    const { data: logoResponse } = feeReceiptLogo();

    useEffect(() => {
        try {
            const storedUser = localStorage.getItem('username');
            if (storedUser) setUserName(storedUser);

            const generalConfigStr = localStorage.getItem('ivrmgeneralconfiglist');
            if (generalConfigStr) {
                const generalConfig = JSON.parse(generalConfigStr);
                if (Array.isArray(generalConfig) && generalConfig.length > 0) {
                    setCopyrightText(generalConfig[0].ivrmgC_Disclaimer || '');
                }
            }

            const admFigStr = localStorage.getItem('admfigsettings');
            if (admFigStr) {
                const admFig = JSON.parse(admFigStr);
                if (Array.isArray(admFig) && admFig.length > 0 && admFig[0].asC_Logo_Path) {
                    setLogoUrl(admFig[0].asC_Logo_Path);
                }
            }

            const feeConfigStr = localStorage.getItem('feeconfigsettings');
            if (feeConfigStr) {
                const feeConfig = JSON.parse(feeConfigStr);
                if (Array.isArray(feeConfig) && feeConfig.length > 0 && feeConfig[0].fmC_GroupOrTermFlg) {
                    setLocalGroupOrTerm(feeConfig[0].fmC_GroupOrTermFlg === 'G' ? 'G' : 'T');
                }
            }
        } catch {
            // Ignore malformed localStorage entries
        }
    }, []);

    useEffect(() => {
        const apiLogo = (logoResponse as any)?.data?.[0]?.asC_Logo_Path;
        if (apiLogo) {
            setLogoUrl(apiLogo);
        }
    }, [logoResponse]);

    const configFlag = masterConfiguration?.data?.[0]?.fmC_GroupOrTermFlg;
    const groupOrTerm: 'T' | 'G' = configFlag === 'G' ? 'G' : configFlag === 'T' ? 'T' : (localGroupOrTerm ?? 'T');

    const { data: detailsResponse, isLoading: isLoadingDetails } = useMonthlyCollectionDetails(groupOrTerm, true);

    const detailsPayload = detailsResponse?.data ?? (detailsResponse as any);

    const initialStudents: IMonthlyCollectionStudentItem[] = useMemo(
        () => (Array.isArray(detailsPayload?.studentlist) ? detailsPayload.studentlist : []),
        [detailsPayload]
    );
    const initialCustomGroups: IMonthlyCollectionCustomGroupItem[] = useMemo(
        () => (Array.isArray(detailsPayload?.customlist) ? detailsPayload.customlist : []),
        [detailsPayload]
    );
    const initialFeeGroups: IMonthlyCollectionFeeGroupItem[] = useMemo(
        () => (Array.isArray(detailsPayload?.grouplist) ? detailsPayload.grouplist : []),
        [detailsPayload]
    );
    const initialTerms: IMonthlyCollectionTermItem[] = useMemo(
        () => (Array.isArray(detailsPayload?.fillmastergroup) ? detailsPayload.fillmastergroup : []),
        [detailsPayload]
    );

    const monthColumns = useMemo(() => getMonthColumnHeaders(reportHeads), [reportHeads]);

    const handleReportGenerated = (
        rows: IMonthlyCollectionReportRow[],
        heads: IMonthlyCollectionReportHead[],
        range: { fromDate: string; toDate: string }
    ) => {
        setReportRows(rows);
        setReportHeads(heads);
        setDateRange(range);
    };

    const handleReset = () => {
        setReportRows([]);
        setReportHeads([]);
        setDateRange({ fromDate: '', toDate: '' });
    };

    return (
        <div className='min-h-screen bg-gray-50 py-6'>
            <div className='mx-auto max-w-7xl space-y-6 px-4'>
                <MonthlyCollectionForm
                    groupOrTerm={groupOrTerm}
                    initialStudents={initialStudents}
                    initialCustomGroups={initialCustomGroups}
                    initialFeeGroups={initialFeeGroups}
                    initialTerms={initialTerms}
                    isLoadingDetails={isLoadingDetails}
                    onReportGenerated={handleReportGenerated}
                    onReportLoadingChange={setIsReportLoading}
                    onReset={handleReset}
                />

                <MonthlyCollectionTable
                    rows={reportRows}
                    monthColumns={monthColumns}
                    isLoading={isReportLoading}
                    logoUrl={logoUrl}
                    userName={userName}
                    copyrightText={copyrightText}
                    fromDate={dateRange.fromDate}
                    toDate={dateRange.toDate}
                />
            </div>
        </div>
    );
}
