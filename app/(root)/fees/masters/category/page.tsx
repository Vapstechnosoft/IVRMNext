'use client';

import { Button } from '@/components/ui/button';
import { GenericDataTable, useDataTableProps } from '@/components/ui/data-table/generic-data-table';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { FormProvider, useFormContext } from '@/components/ui/form/form-provider';
import { Label } from '@/components/ui/label';
import { fetchPagedChunks } from '@/components/ui/ms-data-table/MS_data-table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FEES_QUERY_KEYS } from '@/constants/query-keys';
import { useAcademicYearDropdown, useClassCategoryDropdown, useMasterYearlyCategory } from '@/hooks/fees/useMasters';
import { tableSearchVariables } from '@/lib/data-table.config';
import { getMasterClassYearlyCategory } from '@/server/fees/masters/class_yearly_category';
import type { IMasterClassYearlyList } from '@/types/fees/masters/masters';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import { parseAsInteger, useQueryState } from 'nuqs';
import { use, useMemo, useState } from 'react';
import AddMasterClassForm from './_components/add-form';
import { masterClassYearlyCategoryColumns } from './_components/columns';
import DeleteMasterClassForm from './_components/toggle-form';

const ALL_OPTION = 'all';

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function parseClassNames(raw: unknown): string {
    if (Array.isArray(raw)) return raw.join(', ');
    if (typeof raw !== 'string') return String(raw ?? '');
    try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.join(', ') : String(parsed ?? raw);
    } catch {
        return raw;
    }
}

function matchesSearchQuery(row: IMasterClassYearlyList, query: string): boolean {
    const q = query.trim().toLowerCase();
    if (!q) return true;

    const startsWord = (text: string) => text.startsWith(q) || text.includes(` ${q}`);
    const yearText = String(row.asmaY_Year ?? '').toLowerCase();
    const categoryText = String(row.fmcC_ClassCategoryName ?? '').toLowerCase();
    const classText = parseClassNames(row.asmcL_ClassName).toLowerCase();

    return startsWord(yearText) || startsWord(categoryText) || startsWord(classText);
}

export default function MasterClassPage(props: { searchParams: SearchParams }) {
    const searchParams = use(props.searchParams);
    const queryClient = useQueryClient();
    const [, setCurrentPage] = useQueryState(tableSearchVariables.page, parseAsInteger.withOptions({ shallow: false }).withDefault(1));

    const [selectedYearId, setSelectedYearId] = useState<string>(ALL_OPTION);
    const [selectedCategoryId, setSelectedCategoryId] = useState<string>(ALL_OPTION);

    const searchQuery = String(searchParams?.search_query ?? '').trim();
    const sortColumn = String(searchParams?.sort_column ?? '').trim();
    const sortDirection =
        String(searchParams?.sort_direction ?? 'asc')
            .trim()
            .toLowerCase() === 'desc'
            ? 'desc'
            : 'asc';
    const hasFilterOrSearch = selectedYearId !== ALL_OPTION || selectedCategoryId !== ALL_OPTION || searchQuery !== '' || sortColumn !== '';

    const { data: academicYearOptions, isLoading: academicYearsLoading } = useAcademicYearDropdown();
    const { data: categoryOptions, isLoading: categoriesLoading } = useClassCategoryDropdown();

    const academicYears = useMemo(() => (Array.isArray(academicYearOptions?.data) ? academicYearOptions.data : []), [academicYearOptions]);
    const classCategories = useMemo(() => (Array.isArray(categoryOptions?.data) ? categoryOptions.data : []), [categoryOptions]);

    const { data: pagedResponse, isLoading: pagedLoading, error: pagedError, refetch } = useMasterYearlyCategory(searchParams);

    const {
        data: allRecordsResponse,
        isLoading: allRecordsLoading,
        error: allRecordsError
    } = useQuery({
        queryKey: [FEES_QUERY_KEYS.FEE_CLASS_YEARLY_CATEGORY, 'all-records'],
        queryFn: async () =>
            fetchPagedChunks<IMasterClassYearlyList>(getMasterClassYearlyCategory, {
                page: 1,
                page_size: 500,
                sort_column: '',
                sort_direction: 'asc'
            }),
        enabled: hasFilterOrSearch,
        staleTime: 0
    });

    const filteredResponse = useMemo(() => {
        if (!hasFilterOrSearch) return pagedResponse;

        const rawRows: IMasterClassYearlyList[] = Array.isArray(allRecordsResponse?.data)
            ? allRecordsResponse.data
            : Array.isArray(allRecordsResponse)
              ? allRecordsResponse
              : [];

        const selectedYearObj = selectedYearId !== ALL_OPTION ? academicYears.find((y) => String(y.asmaY_Id) === selectedYearId) : null;
        const selectedCategoryObj =
            selectedCategoryId !== ALL_OPTION ? classCategories.find((c: any) => String(c.fmcC_Id) === selectedCategoryId) : null;

        const rows = rawRows.filter((row) => {
            if (selectedYearId !== ALL_OPTION) {
                const rowYearId = row.asmaY_Id !== undefined && row.asmaY_Id !== null ? String(row.asmaY_Id) : '';
                const yearMatches = rowYearId
                    ? rowYearId === selectedYearId
                    : Boolean(
                          selectedYearObj?.asmaY_Year &&
                              String(row.asmaY_Year ?? '')
                                  .trim()
                                  .toLowerCase() === String(selectedYearObj.asmaY_Year).trim().toLowerCase()
                      );
                if (!yearMatches) return false;
            }

            if (selectedCategoryId !== ALL_OPTION) {
                const rowCategoryId = row.fmcC_Id !== undefined && row.fmcC_Id !== null ? String(row.fmcC_Id) : '';
                const categoryMatches = rowCategoryId
                    ? rowCategoryId === selectedCategoryId
                    : Boolean(
                          selectedCategoryObj?.fmcC_ClassCategoryName &&
                              String(row.fmcC_ClassCategoryName ?? '')
                                  .trim()
                                  .toLowerCase() === String(selectedCategoryObj.fmcC_ClassCategoryName).trim().toLowerCase()
                      );
                if (!categoryMatches) return false;
            }

            if (searchQuery && !matchesSearchQuery(row, searchQuery)) {
                return false;
            }

            return true;
        });

        if (sortColumn) {
            rows.sort((a, b) => {
                const getSortValue = (item: IMasterClassYearlyList) => {
                    if (sortColumn === 'asmcL_ClassName') return parseClassNames(item.asmcL_ClassName);
                    if (sortColumn === 'fmcC_ClassCategoryName') return String(item.fmcC_ClassCategoryName ?? '');
                    if (sortColumn === 'asmaY_Year') return String(item.asmaY_Year ?? '');
                    return String((item as any)?.[sortColumn] ?? '');
                };

                const valA = getSortValue(a).trim();
                const valB = getSortValue(b).trim();
                const cmp = valA.localeCompare(valB, undefined, { sensitivity: 'base', numeric: true });
                return sortDirection === 'desc' ? -cmp : cmp;
            });
        }

        return {
            success: allRecordsResponse?.success ?? true,
            message: allRecordsResponse?.message ?? '',
            data: rows,
            total: rows.length
        };
    }, [
        hasFilterOrSearch,
        pagedResponse,
        allRecordsResponse,
        selectedYearId,
        selectedCategoryId,
        searchQuery,
        sortColumn,
        sortDirection,
        academicYears,
        classCategories
    ]);

    const handleRefetch = () => {
        refetch();
        queryClient.invalidateQueries({ queryKey: [FEES_QUERY_KEYS.FEE_CLASS_YEARLY_CATEGORY] });
    };

    const handleYearFilterChange = (val: string) => {
        setSelectedYearId(val);
        setCurrentPage(1);
    };

    const handleCategoryFilterChange = (val: string) => {
        setSelectedCategoryId(val);
        setCurrentPage(1);
    };

    const handleClearFilters = () => {
        setSelectedYearId(ALL_OPTION);
        setSelectedCategoryId(ALL_OPTION);
        setCurrentPage(1);
    };

    return (
        <FormProvider<IMasterClassYearlyList>>
            <MasterClassPageContent
                response={filteredResponse}
                isLoading={hasFilterOrSearch ? allRecordsLoading : pagedLoading}
                error={hasFilterOrSearch ? allRecordsError : pagedError}
                refetch={handleRefetch}
                hasFilterOrSearch={hasFilterOrSearch}
                academicYears={academicYears}
                academicYearsLoading={academicYearsLoading}
                selectedYearId={selectedYearId}
                onYearChange={handleYearFilterChange}
                classCategories={classCategories}
                categoriesLoading={categoriesLoading}
                selectedCategoryId={selectedCategoryId}
                onCategoryChange={handleCategoryFilterChange}
                onClearFilters={handleClearFilters}
            />
        </FormProvider>
    );
}

function MasterClassPageContent({
    response,
    isLoading,
    error,
    refetch,
    hasFilterOrSearch,
    academicYears,
    academicYearsLoading,
    selectedYearId,
    onYearChange,
    classCategories,
    categoriesLoading,
    selectedCategoryId,
    onCategoryChange,
    onClearFilters
}: {
    response: any;
    isLoading: boolean;
    error: any;
    refetch: () => void;
    hasFilterOrSearch: boolean;
    academicYears: any[];
    academicYearsLoading: boolean;
    selectedYearId: string;
    onYearChange: (val: string) => void;
    classCategories: any[];
    categoriesLoading: boolean;
    selectedCategoryId: string;
    onCategoryChange: (val: string) => void;
    onClearFilters: () => void;
}) {
    const { openAddForm } = useFormContext<IMasterClassYearlyList>();
    const tableProps = useDataTableProps(response);

    return (
        <div className='min-h-screen'>
            <div className='container space-y-4 p-1'>
                {/* Header & Filters */}
                <div className='flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between'>
                    <div className='flex flex-wrap items-end gap-4 rounded-xl border bg-card p-4 shadow-sm'>
                        {/* Academic Year Filter */}
                        <div className='flex w-full flex-col gap-1.5 sm:w-56'>
                            <Label htmlFor='filter-academic-year' className='font-semibold text-sm'>
                                Academic Year
                            </Label>
                            <Select value={selectedYearId} onValueChange={onYearChange} disabled={academicYearsLoading}>
                                <SelectTrigger id='filter-academic-year'>
                                    <SelectValue placeholder='All Academic Years' />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={ALL_OPTION}>All Academic Years</SelectItem>
                                    {academicYears.map((year) => (
                                        <SelectItem key={year.asmaY_Id} value={String(year.asmaY_Id)}>
                                            {year.asmaY_Year}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Class Category Filter */}
                        <div className='flex w-full flex-col gap-1.5 sm:w-64'>
                            <Label htmlFor='filter-class-category' className='font-semibold text-sm'>
                                Class Category
                            </Label>
                            <Select value={selectedCategoryId} onValueChange={onCategoryChange} disabled={categoriesLoading}>
                                <SelectTrigger id='filter-class-category'>
                                    <SelectValue placeholder='All Class Categories' />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={ALL_OPTION}>All Class Categories</SelectItem>
                                    {classCategories.map((cat: any) => (
                                        <SelectItem key={cat.fmcC_Id} value={String(cat.fmcC_Id)}>
                                            {cat.fmcC_ClassCategoryName}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {(selectedYearId !== ALL_OPTION || selectedCategoryId !== ALL_OPTION) && (
                            <Button type='button' variant='outline' size='sm' onClick={onClearFilters} className='h-9'>
                                <X className='mr-1 h-4 w-4' />
                                Clear Filters
                            </Button>
                        )}
                    </div>

                    <Button
                        type='button'
                        onClick={openAddForm}
                        className='w-fit shadow-md transition-all duration-200 hover:scale-105 hover:shadow-lg'>
                        <Plus className='h-4 w-4' />
                        Add Yearly Category
                    </Button>
                </div>

                {/* Data Table Section */}
                <CollapsibleSection
                    defaultOpen
                    variant='default'
                    size='lg'
                    className='shadow-lg transition-shadow duration-300 hover:shadow-xl'>
                    <GenericDataTable<IMasterClassYearlyList>
                        {...tableProps}
                        columns={masterClassYearlyCategoryColumns}
                        isLoading={isLoading}
                        error={error}
                        manualPagination={!hasFilterOrSearch}
                        manualFiltering={!hasFilterOrSearch}
                        manualSorting={!hasFilterOrSearch}
                        columnPinning={{ right: ['actions'] }}
                        loadingMessage='Loading yearly class categories...'
                        noDataTitle='No Records Found'
                        noDataDescription='Start by adding a new Yearly Category'
                        errorTitle='Error Loading Data'
                    />
                </CollapsibleSection>

                {/* Forms */}
                <FormSections refetch={refetch} />
            </div>
        </div>
    );
}

function FormSections({ refetch }: { refetch: () => void }) {
    const { isAddFormOpen, isDeleteFormOpen, selectedRow, closeAddForm, closeDeleteForm, addFormRef } =
        useFormContext<IMasterClassYearlyList>();

    const handleSuccess = () => {
        refetch();
    };

    return (
        <>
            {/* Add Form */}
            {isAddFormOpen && (
                <div ref={addFormRef}>
                    <CollapsibleSection
                        title='Add New Yearly Class Category'
                        description='Fill in the details below to create a new mapping'
                        defaultOpen
                        variant='outline'
                        size='md'
                        className='slide-in-from-top-4 animate-in shadow-lg duration-300'>
                        <div className='relative'>
                            <Button
                                type='button'
                                onClick={closeAddForm}
                                variant='ghost'
                                size='sm'
                                className='-top-[3.5rem] absolute right-12 w-fit border p-2 shadow-md hover:bg-destructive/10'>
                                <X className='h-4 w-4 text-destructive' /> Close
                            </Button>
                            <AddMasterClassForm
                                onSuccess={() => {
                                    handleSuccess();
                                    closeAddForm();
                                }}
                            />
                        </div>
                    </CollapsibleSection>
                </div>
            )}

            {/* Delete Form */}
            {isDeleteFormOpen && selectedRow && (
                <DeleteMasterClassForm
                    rowData={selectedRow}
                    onClose={closeDeleteForm}
                    onSuccess={() => {
                        handleSuccess();
                        closeDeleteForm();
                    }}
                />
            )}
        </>
    );
}
