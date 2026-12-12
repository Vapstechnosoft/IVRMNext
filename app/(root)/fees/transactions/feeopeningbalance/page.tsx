'use client';

import { Button } from '@/components/ui/button';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { FormProvider, useFormContext } from '@/components/ui/form/form-provider';
import { Label } from '@/components/ui/label';
import { MSDataTable } from '@/components/ui/ms-data-table/MS_data-table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFeeOpeningBalanceList, useFeeOpeningPDAList, useopeningacademicyerdropdowndatafee } from '@/hooks/fees/useTrasactions';
import { Plus, X } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import AddFeeOpeningBalanceForm from './_components/add-form';
import DeleteOpeningBalanceForm from './_components/delete-form';

import type { OpeningBalanceRow } from '@/types/fees/transactions/transactions';
import { openingBalanceColumns } from './_components/columns';

interface ApiResponse<T> {
    success: boolean;
    message: string;
    data: T;
    total?: number;
}

export default function FeeOpeningBalancePage() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const pathname = usePathname();

    const [selectedAsmayId, setSelectedAsmayId] = useState<number | null>(null);
    const [activeTab, setActiveTab] = useState<'Fee' | 'PDA'>('Fee');
    const [knownTotals, setKnownTotals] = useState<Record<string, number>>({});

    const { data: academicYearData, isLoading: loadingYears } = useopeningacademicyerdropdowndatafee();

    // Memoize searchParams to prevent infinite loop
    const searchParamsString = useMemo(() => searchParams?.toString() || '', [searchParams]);

    const totalCacheKey = useMemo(() => {
        const params = new URLSearchParams(searchParamsString);
        const searchQuery = params.get('search_query') || '';
        const searchColumns = params.get('search_columns') || '';
        return `${selectedAsmayId ?? 0}_${activeTab}_${searchQuery}_${searchColumns}`;
    }, [selectedAsmayId, activeTab, searchParamsString]);

    // Cap page_size to known total on page 1 so oversized page sizes don't cause empty backend responses
    const apiSearchParams = useMemo(() => {
        const params = new URLSearchParams(searchParamsString);
        const entries = Object.fromEntries(params.entries());
        const requestedPage = Number(entries.page) || 1;
        const requestedPageSize = Number(entries.page_size) || 10;
        const knownTotal = knownTotals[totalCacheKey];

        if (requestedPage === 1 && typeof knownTotal === 'number' && knownTotal > 0 && requestedPageSize > knownTotal) {
            entries.page_size = String(knownTotal);
        }

        return entries;
    }, [searchParamsString, knownTotals, totalCacheKey]);

    const {
        data: feeResponse,
        isLoading: feeLoading,
        refetch: refetchFee,
        isFetching: isFeeFetching
    } = useFeeOpeningBalanceList(selectedAsmayId || 0, apiSearchParams as any);

    const {
        data: pdaResponse,
        isLoading: pdaLoading,
        refetch: refetchPDA,
        isFetching: isPdaFetching
    } = useFeeOpeningPDAList(selectedAsmayId || 0, apiSearchParams as any);

    const activeResponse = (activeTab === 'Fee' ? feeResponse : pdaResponse) as ApiResponse<OpeningBalanceRow[]> | undefined;
    const isLoading = activeTab === 'Fee' ? feeLoading || isFeeFetching : pdaLoading || isPdaFetching;

    useEffect(() => {
        if (isLoading || !selectedAsmayId) return;
        const total = activeResponse?.total;
        if (typeof total === 'number' && total > 0) {
            setKnownTotals((prev) => (prev[totalCacheKey] === total ? prev : { ...prev, [totalCacheKey]: total }));
        }
    }, [isLoading, selectedAsmayId, activeResponse?.total, totalCacheKey]);

    const resetPageQuery = useCallback(() => {
        const params = new URLSearchParams(searchParamsString);
        if (params.has('page')) {
            params.delete('page');
            const query = params.toString();
            router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
        }
    }, [searchParamsString, router, pathname]);

    const handleAcademicYearChange = useCallback(
        (id: number | null) => {
            setSelectedAsmayId(id);
            resetPageQuery();
        },
        [resetPageQuery]
    );

    const handleTabChange = useCallback(
        (tab: 'Fee' | 'PDA') => {
            setActiveTab(tab);
            resetPageQuery();
        },
        [resetPageQuery]
    );

    const refetchAll = useCallback(() => {
        if (activeTab === 'Fee') {
            refetchFee();
        } else {
            refetchPDA();
        }
    }, [activeTab, refetchFee, refetchPDA]);

    return (
        <FormProvider<OpeningBalanceRow>>
            <PageContent
                selectedAsmayId={selectedAsmayId}
                setSelectedAsmayId={handleAcademicYearChange}
                academicYearData={academicYearData}
                loadingYears={loadingYears}
                activeTab={activeTab}
                setActiveTab={handleTabChange}
                activeResponse={activeResponse}
                isLoading={isLoading}
                refetchAll={refetchAll}
            />
        </FormProvider>
    );
}

function PageContent({
    selectedAsmayId,
    setSelectedAsmayId,
    academicYearData,
    loadingYears,
    activeTab,
    setActiveTab,
    activeResponse,
    isLoading,
    refetchAll
}: {
    selectedAsmayId: number | null;
    setSelectedAsmayId: (id: number | null) => void;
    academicYearData: any;
    loadingYears: boolean;
    activeTab: 'Fee' | 'PDA';
    setActiveTab: (tab: 'Fee' | 'PDA') => void;
    activeResponse: ApiResponse<OpeningBalanceRow[]> | undefined;
    isLoading: boolean;
    refetchAll: () => void;
}) {
    const { openAddForm } = useFormContext<OpeningBalanceRow>();

    const tableData = Array.isArray(activeResponse?.data) ? activeResponse.data : [];
    const totalRecords = activeResponse?.total ?? tableData.length ?? 0;

    return (
        <div className='min-h-screen bg-gray-50'>
            <div className='container mx-auto space-y-6 p-6'>
                <div className='flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between'>
                    <div className='flex items-center gap-6 rounded-lg border bg-white px-5 py-4 shadow-sm'>
                        <Label className='whitespace-nowrap text-right'>
                            Academic Year <span className='text-red-500'>*</span>
                        </Label>

                        <Select
                            value={selectedAsmayId?.toString() || ''}
                            onValueChange={(v) => setSelectedAsmayId(v ? Number(v) : null)}
                            disabled={loadingYears}>
                            <SelectTrigger className='w-64'>
                                <SelectValue placeholder='Select Academic Year' />
                            </SelectTrigger>
                            <SelectContent>
                                {academicYearData?.data?.map((item: any) => (
                                    <SelectItem key={item.asmaY_Id} value={String(item.asmaY_Id)}>
                                        {item.asmaY_Year}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className='mr-auto flex gap-12 rounded-lg border bg-white px-7 py-4 shadow-sm'>
                        {(['Fee', 'PDA'] as const).map((val) => (
                            <label key={val} className='flex cursor-pointer gap-3'>
                                <input
                                    type='radio'
                                    name='openingType'
                                    value={val}
                                    checked={activeTab === val}
                                    onChange={() => setActiveTab(val)}
                                    className='h-6 w-6 text-blue-600 accent-blue-600'
                                />
                                <span className='font-semibold text-lg'>{val}</span>
                            </label>
                        ))}
                    </div>

                    <Button
                        type='button'
                        onClick={openAddForm}
                        // disabled={!selectedAsmayId}
                        className='w-fit shadow-md transition-all duration-200 hover:scale-105 hover:shadow-lg'
                    >
                        <Plus className='h-4 w-4' />
                        Add Fee Opening Balance
                    </Button>
                </div>

                <CollapsibleSection defaultOpen={true} variant='default' size='lg' className='rounded-xl border bg-white shadow-xl'>
                    {!selectedAsmayId ? (
                        <div className='py-24 text-center'>
                            <p className='font-semibold text-2xl text-muted-foreground'>Please select an Academic Year</p>
                            <p className='mt-3 text-lg text-muted-foreground'>
                                to view {activeTab === 'Fee' ? 'Fee' : 'PDA'} opening balance records
                            </p>
                        </div>
                    ) : (
                        <MSDataTable<OpeningBalanceRow>
                            data={tableData}
                            totalItems={totalRecords}
                            columns={openingBalanceColumns}
                            isLoading={isLoading}
                            columnPinning={{ right: ['actions'] }}
                            loadingMessage={`Loading ${activeTab} Opening Balances...`}
                            isPaginationRequired={true}
                            isSearchRequired={true}
                        />
                    )}
                </CollapsibleSection>

                <FormSections refetch={refetchAll} activeTab={activeTab} selectedAsmayId={selectedAsmayId} />
            </div>
        </div>
    );
}

function FormSections({
    refetch,
    activeTab,
    selectedAsmayId
}: { refetch: () => void; activeTab: 'Fee' | 'PDA'; selectedAsmayId: number | null }) {
    const { isAddFormOpen, isDeleteFormOpen, selectedRow, closeAddForm, closeDeleteForm, addFormRef } = useFormContext<OpeningBalanceRow>();

    const handleAddSuccess = useCallback(() => {
        closeAddForm();
        refetch();
    }, [closeAddForm, refetch]);

    const handleDeleteSuccess = useCallback(() => {
        closeDeleteForm();
        refetch();
    }, [closeDeleteForm, refetch]);

    return (
        <>
            {isAddFormOpen && (
                <div ref={addFormRef}>
                    <CollapsibleSection
                        title='Add Fee Opening Balance'
                        description='Enter opening balance for students'
                        defaultOpen={true}
                        variant='outline'
                        size='md'
                        className='slide-in-from-top-4 animate-in shadow-2xl'>
                        <div className='relative'>
                            <Button
                                type='button'
                                onClick={closeAddForm}
                                variant='ghost'
                                size='sm'
                                className='-top-[3.5rem] absolute right-12 w-fit border p-2 shadow-md hover:bg-destructive/10'>
                                <X className='h-4 w-4 text-destructive' /> Close
                            </Button>

                            <AddFeeOpeningBalanceForm academicYear={selectedAsmayId} onSuccess={handleAddSuccess} />
                        </div>
                    </CollapsibleSection>
                </div>
            )}

            {isDeleteFormOpen && selectedRow && (
                <DeleteOpeningBalanceForm
                    rowData={selectedRow}
                    activeTab={activeTab}
                    onClose={closeDeleteForm}
                    onSuccess={handleDeleteSuccess}
                />
            )}
        </>
    );
}
