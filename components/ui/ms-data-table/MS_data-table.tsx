'use client';

import { Button } from '@/components/ui/button';
import { DataTableToolbar as UrlDataTableToolbar } from '@/components/ui/data-table/data-table-toolbar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DataTableSkeleton } from '@/components/ui/view-data-table/view-data-table-skeleton';
import { DataTableToolbar as CallbackDataTableToolbar } from '@/components/ui/view-data-table/view-data-table-toolbar';
import { getCommonPinningStyles, tableSearchVariables } from '@/lib/data-table.config';
import { cn } from '@/lib/utils';
import type { ApiSearchparams } from '@/types';
import { DoubleArrowLeftIcon, DoubleArrowRightIcon } from '@radix-ui/react-icons';
import {
    type ColumnDef,
    type ColumnPinningState,
    type PaginationState,
    type Row,
    type SortingState,
    type Table as TanStackTable,
    flexRender,
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable
} from '@tanstack/react-table';
import { ChevronLeftIcon, ChevronRightIcon, Database, RefreshCw } from 'lucide-react';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryState } from 'nuqs';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { toast } from 'sonner';

export interface MSDataTableRef {
    resetSelection: () => void;
}

/**
 * Computes the 1-based serial number for a row across both manual (server-side)
 * and client-side paginated TanStack tables.
 */
export function getTableRowSerialNumber<TData>(row: Row<TData>, table: TanStackTable<TData>): number {
    const pageIndex = table.getState().pagination.pageIndex || 0;
    const pageSize = table.getState().pagination.pageSize || 10;
    const modelRows = table.getRowModel().rows;
    const indexInModel = modelRows.findIndex((r) => r.id === row.id);
    const rowOffset = indexInModel >= 0 ? indexInModel : row.index;

    return modelRows.length > pageSize ? rowOffset + 1 : pageIndex * pageSize + rowOffset + 1;
}

export interface MSDataTableProps<TData, TValue = unknown> {
    data?: TData[];
    columns: ColumnDef<TData, TValue>[];
    totalItems?: number;
    pageSizeOptions?: number[];
    defaultPageSize?: number;
    isLoading?: boolean;
    error?: Error | null;
    success?: boolean;
    errorMessage?: string;
    showViewOptions?: boolean;
    showExportOptions?: boolean;
    showSearchColumns?: boolean;
    showSearch?: boolean;
    showSorting?: boolean;
    showPagination?: boolean;
    isSearchRequired?: boolean;
    isPaginationRequired?: boolean;
    columnPinning?: ColumnPinningState;
    tableContainerClassName?: string;
    maxSelectableRows?: number;
    defaultSelectedRowIds?: string[];
    onRowSelectionChange?: (selectedRows: TData[]) => void;
    onFetchAllRows?: () => Promise<TData[]>;
    onSearchQueryChange?: (value: ApiSearchparams) => void;
    onPageChange?: (page: number) => void;
    getRowId?: (originalRow: TData, index: number) => string;
    loadingMessage?: string;
    errorTitle?: string;
    noDataTitle?: string;
    noDataDescription?: string;
    requestFailedTitle?: string;
    searchQuery?: string;
    currentApiParams?: ApiSearchparams;
    manualPagination?: boolean;
    manualSorting?: boolean;
    manualFiltering?: boolean;
    syncWithUrl?: boolean;
    compact?: boolean;
}

/**
 * Fetches remaining chunks when a paginated backend endpoint caps returned rows
 * below the requested page_size (e.g. returning 10 rows when page_size=20).
 */
export async function fetchPagedChunks<T = any>(fetchPage: (params: ApiSearchparams) => Promise<any>, searchParams: ApiSearchparams = {}) {
    const requestedPage = Number(searchParams?.page) || 1;
    const requestedPageSize = Number(searchParams?.page_size) || 10;

    const res = await fetchPage(searchParams);
    const extractRows = (payload: any): T[] => (Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : []);

    const initialRows = extractRows(res);
    const total = typeof res?.total === 'number' ? res.total : initialRows.length;
    const startIdx = (requestedPage - 1) * requestedPageSize;
    const expectedCount = Math.max(0, Math.min(requestedPageSize, total - startIdx));

    if (initialRows.length > 0 && initialRows.length < expectedCount) {
        const chunkSize = initialRows.length;

        if (startIdx % chunkSize === 0) {
            const chunkPages: number[] = [];
            for (let offset = startIdx + chunkSize; offset < startIdx + expectedCount; offset += chunkSize) {
                chunkPages.push(offset / chunkSize + 1);
            }
            const chunkResponses = await Promise.all(
                chunkPages.map((chunkPage) =>
                    fetchPage({
                        ...searchParams,
                        page: chunkPage,
                        page_size: chunkSize
                    })
                )
            );
            const combined = [...initialRows, ...chunkResponses.flatMap(extractRows)].slice(0, expectedCount);
            return Array.isArray(res) ? combined : { ...res, data: combined, total };
        }

        const alignedStartPage = Math.floor(startIdx / chunkSize) + 1;
        const alignedEndPage = Math.floor((startIdx + expectedCount - 1) / chunkSize) + 1;
        const alignedPages = Array.from({ length: alignedEndPage - alignedStartPage + 1 }, (_, idx) => alignedStartPage + idx);
        const chunkResponses = await Promise.all(
            alignedPages.map((chunkPage) =>
                fetchPage({
                    ...searchParams,
                    page: chunkPage,
                    page_size: chunkSize
                })
            )
        );
        const sliceStart = startIdx - (alignedStartPage - 1) * chunkSize;
        const combined = chunkResponses.flatMap(extractRows).slice(sliceStart, sliceStart + expectedCount);
        return Array.isArray(res) ? combined : { ...res, data: combined, total };
    }

    return res;
}

/**
 * Common data table supporting both URL-synced pagination (default) and
 * callback-controlled pagination (`onSearchQueryChange` / `currentApiParams`),
 * without modifying the legacy shared `data-table` or `view-data-table` components.
 */
export const MSDataTable = forwardRef<MSDataTableRef, MSDataTableProps<any>>(function MSDataTable<TData, TValue = unknown>(
    props: MSDataTableProps<TData, TValue>,
    ref: React.Ref<MSDataTableRef>
) {
    if (props.onSearchQueryChange || props.syncWithUrl === false) {
        return <CallbackMSDataTable {...props} tableRef={ref} />;
    }
    return <UrlMSDataTable {...props} tableRef={ref} />;
}) as <TData, TValue = unknown>(props: MSDataTableProps<TData, TValue> & { ref?: React.Ref<MSDataTableRef> }) => React.ReactElement;

function UrlMSDataTable<TData, TValue>(props: MSDataTableProps<TData, TValue> & { tableRef?: React.Ref<MSDataTableRef> }) {
    const pageSizeOptions = props.pageSizeOptions ?? [10, 20, 30, 40, 50];
    const fallbackPageSize = props.defaultPageSize ?? (pageSizeOptions.length > 0 ? pageSizeOptions[0] : 10);

    const [currentPage, setCurrentPage] = useQueryState(
        tableSearchVariables.page,
        parseAsInteger.withOptions({ shallow: false }).withDefault(1)
    );
    const [pageSize, setPageSize] = useQueryState(
        tableSearchVariables.page_size,
        parseAsInteger.withOptions({ shallow: false, history: 'push' }).withDefault(fallbackPageSize)
    );
    const [sortBy, setSortBy] = useQueryState(
        tableSearchVariables.sort_column,
        parseAsString.withOptions({ shallow: false }).withDefault('')
    );
    const [order, setOrder] = useQueryState(
        tableSearchVariables.sort_direction,
        parseAsStringLiteral(['asc', 'desc'] as const)
            .withOptions({ shallow: false })
            .withDefault('asc')
    );
    const [searchQuery] = useQueryState(tableSearchVariables.search, parseAsString.withOptions({ shallow: false }).withDefault(''));
    const [searchColumnsQuery] = useQueryState(
        tableSearchVariables.search_columns,
        parseAsString.withOptions({ shallow: false }).withDefault('')
    );

    return (
        <MSDataTableCore
            {...props}
            tableRef={props.tableRef}
            mode='url'
            pageSizeOptions={pageSizeOptions}
            currentPage={currentPage}
            pageSize={pageSize}
            sortBy={sortBy}
            order={order}
            searchQuery={searchQuery}
            searchColumnsQuery={searchColumnsQuery}
            onApplyPagination={(nextPage, nextPageSize) => {
                setCurrentPage(nextPage);
                setPageSize(nextPageSize);
                props.onPageChange?.(nextPage);
            }}
            onApplySorting={(nextSortBy, nextOrder) => {
                setSortBy(nextSortBy || null);
                setOrder(nextSortBy ? nextOrder : null);
                setCurrentPage(1);
            }}
        />
    );
}

function CallbackMSDataTable<TData, TValue>(props: MSDataTableProps<TData, TValue> & { tableRef?: React.Ref<MSDataTableRef> }) {
    const { currentApiParams, onSearchQueryChange } = props;
    const isControlledByParams = Boolean(onSearchQueryChange && currentApiParams !== undefined);
    const pageSizeOptions = props.pageSizeOptions ?? [10, 20, 30, 40, 50, 60];
    const apiPage = Number(currentApiParams?.page) || 1;
    const apiPageSize = Number(currentApiParams?.page_size) || props.defaultPageSize || 10;
    const apiSearchQuery = String(currentApiParams?.search_query ?? '');
    const apiSortColumn = String(currentApiParams?.sort_column ?? '');
    const apiSortDirection = (currentApiParams?.sort_direction === 'asc' ? 'asc' : 'desc') as 'asc' | 'desc';

    const [currentPage, setCurrentPage] = useState<number>(apiPage);
    const [pageSize, setPageSize] = useState<number>(apiPageSize);
    const [localSearchQuery, setLocalSearchQuery] = useState<string>(apiSearchQuery);
    const [sortBy, setSortBy] = useState<string>(apiSortColumn);
    const [order, setOrder] = useState<'asc' | 'desc'>(apiSortDirection);

    useEffect(() => {
        if (!isControlledByParams) return;
        setCurrentPage(apiPage);
        setPageSize(apiPageSize);
        setLocalSearchQuery(apiSearchQuery);
        setSortBy(apiSortColumn);
        setOrder(apiSortDirection);
    }, [isControlledByParams, apiPage, apiPageSize, apiSearchQuery, apiSortColumn, apiSortDirection]);

    useEffect(() => {
        if (!isControlledByParams) {
            setCurrentPage(1);
        }
    }, [isControlledByParams, props.data]);

    const emitApiParams = (overrides: Partial<ApiSearchparams>) => {
        onSearchQueryChange?.({
            page: currentPage,
            page_size: pageSize,
            search_query: localSearchQuery,
            sort_column: sortBy || '',
            sort_direction: order || 'desc',
            search_columns: '',
            ...overrides
        });
    };

    return (
        <MSDataTableCore
            {...props}
            tableRef={props.tableRef}
            mode='callback'
            pageSizeOptions={pageSizeOptions}
            currentPage={currentPage}
            pageSize={pageSize}
            sortBy={sortBy}
            order={order}
            searchQuery={localSearchQuery}
            searchColumnsQuery=''
            onApplyPagination={(nextPage, nextPageSize) => {
                setCurrentPage(nextPage);
                setPageSize(nextPageSize);
                emitApiParams({ page: nextPage, page_size: nextPageSize });
                props.onPageChange?.(nextPage);
            }}
            onApplySorting={(nextSortBy, nextOrder) => {
                setSortBy(nextSortBy);
                setOrder(nextOrder);
                setCurrentPage(1);
                emitApiParams({ page: 1, sort_column: nextSortBy, sort_direction: nextOrder });
            }}
            onCallbackSearchChange={(value) => {
                setLocalSearchQuery(value);
                setCurrentPage(1);
                emitApiParams({ page: 1, search_query: value });
            }}
        />
    );
}

interface MSDataTableCoreProps<TData, TValue> extends MSDataTableProps<TData, TValue> {
    tableRef?: React.Ref<MSDataTableRef>;
    mode: 'url' | 'callback';
    pageSizeOptions: number[];
    currentPage: number;
    pageSize: number;
    sortBy: string;
    order: 'asc' | 'desc';
    searchQuery: string;
    searchColumnsQuery: string;
    onApplyPagination: (nextPage: number, nextPageSize: number) => void;
    onApplySorting: (nextSortBy: string, nextOrder: 'asc' | 'desc') => void;
    onCallbackSearchChange?: (value: string) => void;
}

function MSDataTableCore<TData, TValue>({
    tableRef,
    mode,
    data = [],
    columns,
    totalItems = 0,
    pageSizeOptions,
    isLoading = false,
    error,
    success = true,
    errorMessage,
    showViewOptions = false,
    showExportOptions = false,
    showSearchColumns = false,
    showSearch,
    showSorting = false,
    showPagination,
    isSearchRequired,
    isPaginationRequired,
    columnPinning,
    tableContainerClassName,
    maxSelectableRows = 0,
    defaultSelectedRowIds,
    onRowSelectionChange,
    onFetchAllRows,
    getRowId,
    loadingMessage = 'Loading data...',
    errorTitle = 'Error Loading Data',
    noDataTitle = 'No results.',
    noDataDescription,
    requestFailedTitle = 'Request Failed',
    manualPagination = true,
    manualSorting,
    manualFiltering,
    compact = false,
    currentPage,
    pageSize,
    sortBy,
    order,
    searchQuery,
    searchColumnsQuery,
    onApplyPagination,
    onApplySorting,
    onCallbackSearchChange
}: MSDataTableCoreProps<TData, TValue>) {
    const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});
    const [isSelectingAll, setIsSelectingAll] = useState(false);
    const rowSelectionRef = useRef<Record<string, boolean>>({});
    const selectedRowsMapRef = useRef<Map<string, TData>>(new Map());
    const selectAllTokenRef = useRef(0);

    useImperativeHandle(tableRef, () => ({
        resetSelection: () => {
            selectAllTokenRef.current += 1;
            setIsSelectingAll(false);
            setRowSelection({});
            rowSelectionRef.current = {};
            selectedRowsMapRef.current.clear();
            onRowSelectionChange?.([]);
        }
    }));

    useEffect(() => {
        rowSelectionRef.current = rowSelection;
    }, [rowSelection]);

    useEffect(() => {
        if (!Array.isArray(defaultSelectedRowIds)) return;
        setRowSelection((prev) => {
            const updated = { ...prev };
            defaultSelectedRowIds.forEach((id) => {
                updated[id] = true;
            });
            rowSelectionRef.current = updated;
            return updated;
        });
    }, [defaultSelectedRowIds]);

    const paginationEnabled = showPagination ?? isPaginationRequired ?? true;
    const searchEnabled = showSearch ?? isSearchRequired ?? true;

    const backendReturnedFullList = manualPagination && data.length > pageSize && (totalItems === 0 || data.length >= totalItems);
    const effectiveManualPagination = backendReturnedFullList ? false : manualPagination;

    const effectiveTotal = data.length === 0 ? 0 : effectiveManualPagination ? Math.max(totalItems, data.length) : data.length;
    const isFullClientDataset = !effectiveManualPagination || (data.length > 0 && effectiveTotal > 0 && data.length === effectiveTotal);
    const effectiveManualSorting =
        manualSorting !== undefined ? manualSorting : mode === 'callback' && effectiveManualPagination ? true : !isFullClientDataset;
    const effectiveManualFiltering =
        manualFiltering !== undefined ? manualFiltering : mode === 'callback' && effectiveManualPagination ? true : !isFullClientDataset;

    const paginationState = { pageIndex: currentPage - 1, pageSize };
    const pageCount = Math.max(1, Math.ceil(effectiveTotal / pageSize));
    const currentSorting: SortingState = sortBy ? [{ id: sortBy, desc: order === 'desc' }] : [];
    const totalSelectedCount = Object.values(rowSelection).filter(Boolean).length;
    const isAllDataSelectedRef = useRef(false);
    const filteredRowsRef = useRef<Array<{ id: string; original: TData }>>([]);

    const toggleAllData = async (checked: boolean) => {
        const token = ++selectAllTokenRef.current;

        if (!checked) {
            setIsSelectingAll(false);
            setRowSelection({});
            rowSelectionRef.current = {};
            selectedRowsMapRef.current.clear();
            onRowSelectionChange?.([]);
            return;
        }

        if (effectiveTotal === 0) return;

        try {
            if (!effectiveManualPagination) {
                const entries = filteredRowsRef.current;
                if (maxSelectableRows && entries.length > maxSelectableRows) {
                    toast.error(`You can select up to ${maxSelectableRows} rows only.`);
                    return;
                }
                const nextSelection: Record<string, boolean> = {};
                const nextMap = new Map<string, TData>();
                for (const entry of entries) {
                    nextSelection[entry.id] = true;
                    nextMap.set(entry.id, entry.original);
                }
                setRowSelection(nextSelection);
                rowSelectionRef.current = nextSelection;
                selectedRowsMapRef.current = nextMap;
                onRowSelectionChange?.(Array.from(nextMap.values()));
                return;
            }

            let allRows: TData[] = data;
            if (onFetchAllRows && data.length < effectiveTotal) {
                setIsSelectingAll(true);
                allRows = await onFetchAllRows();
            }

            if (token !== selectAllTokenRef.current) return;

            if (maxSelectableRows && allRows.length > maxSelectableRows) {
                toast.error(`You can select up to ${maxSelectableRows} rows only.`);
                return;
            }

            const nextSelection: Record<string, boolean> = {};
            const nextMap = new Map<string, TData>();
            allRows.forEach((row, idx) => {
                const rowId = getRowId ? getRowId(row, idx) : String(idx);
                nextSelection[rowId] = true;
                nextMap.set(rowId, row);
            });

            setRowSelection(nextSelection);
            rowSelectionRef.current = nextSelection;
            selectedRowsMapRef.current = nextMap;
            onRowSelectionChange?.(Array.from(nextMap.values()));
        } catch (err) {
            console.error('Error selecting all rows:', err);
            toast.error('Failed to select all records');
        } finally {
            if (token === selectAllTokenRef.current) {
                setIsSelectingAll(false);
            }
        }
    };

    const handleSortingChange = (updaterOrValue: SortingState | ((old: SortingState) => SortingState)) => {
        const newSortingState = typeof updaterOrValue === 'function' ? updaterOrValue(currentSorting) : updaterOrValue;
        if (JSON.stringify(newSortingState) === JSON.stringify(currentSorting)) {
            return;
        }
        if (newSortingState && newSortingState.length > 0) {
            onApplySorting(newSortingState[0].id, newSortingState[0].desc ? 'desc' : 'asc');
        } else {
            onApplySorting('', mode === 'callback' ? 'desc' : 'asc');
        }
    };

    const handlePaginationChange = (updaterOrValue: PaginationState | ((old: PaginationState) => PaginationState)) => {
        const pagination = typeof updaterOrValue === 'function' ? updaterOrValue(paginationState) : updaterOrValue;
        const nextPageSize = Math.max(1, pagination.pageSize);
        const clampTotal = !effectiveManualPagination ? filteredRowsRef.current.length || effectiveTotal : effectiveTotal;
        const nextPageCount = Math.max(1, Math.ceil(clampTotal / nextPageSize));
        const nextPageIndex = Math.max(0, Math.min(pagination.pageIndex, nextPageCount - 1));

        if (nextPageIndex === paginationState.pageIndex && nextPageSize === paginationState.pageSize) {
            return;
        }

        if (mode === 'url' || !getRowId) {
            setRowSelection({});
            rowSelectionRef.current = {};
            selectedRowsMapRef.current.clear();
            onRowSelectionChange?.([]);
        }
        onApplyPagination(nextPageIndex + 1, nextPageSize);
    };

    const table = useReactTable({
        data,
        columns,
        pageCount: effectiveManualPagination ? pageCount : undefined,
        autoResetPageIndex: false,
        getRowId,
        state: {
            pagination: paginationState,
            sorting: currentSorting,
            globalFilter: searchQuery,
            rowSelection
        },
        onPaginationChange: handlePaginationChange,
        onSortingChange: handleSortingChange,
        onRowSelectionChange: (newSelection) => {
            const selectionObj = typeof newSelection === 'function' ? newSelection(rowSelection) : newSelection;
            const selectedCount = Object.keys(selectionObj).filter((k) => selectionObj[k]).length;

            if (maxSelectableRows && selectedCount > maxSelectableRows) {
                toast.error(`You can select up to ${maxSelectableRows} rows only.`);
                return;
            }

            setRowSelection(selectionObj);
            rowSelectionRef.current = selectionObj;

            const sourceRows =
                mode === 'callback' && effectiveManualFiltering ? table.getCoreRowModel().rows : table.getFilteredRowModel().rows;
            if (getRowId) {
                for (const row of table.getCoreRowModel().rows) {
                    if (selectionObj[row.id]) {
                        selectedRowsMapRef.current.set(row.id, row.original);
                    } else {
                        selectedRowsMapRef.current.delete(row.id);
                    }
                }
                for (const key of selectedRowsMapRef.current.keys()) {
                    if (!selectionObj[key]) {
                        selectedRowsMapRef.current.delete(key);
                    }
                }
                onRowSelectionChange?.(Array.from(selectedRowsMapRef.current.values()));
            } else {
                const selectedRows = sourceRows.filter((r) => selectionObj[r.id]).map((r) => r.original);
                onRowSelectionChange?.(selectedRows);
            }
        },
        globalFilterFn: (row, columnId, filterValue) => {
            const searchCols = searchColumnsQuery ? searchColumnsQuery.split(',') : [];
            if (searchCols.length > 0 && !searchCols.includes(columnId)) {
                return false;
            }
            const value = row.getValue(columnId);
            return value != null && String(value).toLowerCase().includes(String(filterValue).toLowerCase());
        },
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getSortedRowModel: getSortedRowModel(),
        manualPagination: effectiveManualPagination,
        manualSorting: effectiveManualSorting,
        manualFiltering: effectiveManualFiltering,
        meta:
            onFetchAllRows || !effectiveManualPagination
                ? {
                      get isAllDataSelected() {
                          return isAllDataSelectedRef.current;
                      },
                      isSelectingAll,
                      toggleAllData
                  }
                : undefined,
        initialState: {
            columnPinning: columnPinning || { right: ['actions'] }
        }
    });

    const filteredRowEntries = !effectiveManualPagination ? table.getFilteredRowModel().rows : table.getCoreRowModel().rows;
    filteredRowsRef.current = filteredRowEntries.map((r) => ({ id: r.id, original: r.original }));
    const resolvedTotal = !effectiveManualPagination ? filteredRowEntries.length : effectiveTotal;
    isAllDataSelectedRef.current =
        resolvedTotal > 0 &&
        (!effectiveManualPagination ? filteredRowEntries.every((r) => Boolean(rowSelection[r.id])) : totalSelectedCount >= resolvedTotal);

    if (isLoading && mode === 'url') {
        return (
            <div className='flex flex-col items-center justify-center space-y-4 py-12'>
                <RefreshCw className='h-8 w-8 animate-spin text-secondary' />
                <p className='text-muted-foreground text-sm'>{loadingMessage}</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className='flex flex-col items-center justify-center space-y-4 py-12'>
                <div className='rounded-full bg-destructive/10 p-3'>
                    <Database className='h-6 w-6 text-destructive' />
                </div>
                <div className='space-y-2 text-center'>
                    <h3 className='font-semibold text-destructive'>{errorTitle}</h3>
                    <p className='text-muted-foreground text-sm'>{error.message || errorMessage || 'Failed to load data'}</p>
                </div>
            </div>
        );
    }

    if (!success) {
        return (
            <div className='flex flex-col items-center justify-center space-y-4 py-12'>
                <div className='rounded-full bg-destructive/10 p-3'>
                    <Database className='h-6 w-6 text-destructive' />
                </div>
                <div className='space-y-2 text-center'>
                    <h3 className='font-semibold text-destructive'>{requestFailedTitle}</h3>
                    <p className='text-muted-foreground text-sm'>{errorMessage || 'Failed to fetch data'}</p>
                </div>
            </div>
        );
    }

    const currentModelRows = table.getRowModel().rows;
    const manualSliceStart = effectiveManualPagination ? paginationState.pageIndex * pageSize : 0;
    const visibleRows =
        paginationEnabled && currentModelRows.length > pageSize
            ? currentModelRows.slice(manualSliceStart, manualSliceStart + pageSize)
            : currentModelRows;

    const totalPages = table.getPageCount();
    const activePage = table.getState().pagination.pageIndex + 1;

    return (
        <div className={cn('bg-card', mode === 'callback' && 'overflow-hidden rounded-lg')}>
            <div className={cn('w-full space-y-2.5', mode === 'url' && 'overflow-auto')}>
                {mode === 'callback' ? (
                    <CallbackDataTableToolbar
                        table={table}
                        data={data}
                        showExportOptions={showExportOptions}
                        showViewOptions={showViewOptions}
                        showSearch={searchEnabled}
                        showSorting={showSorting}
                        currentSearchQuery={searchQuery}
                        onSearchQueryChange={onCallbackSearchChange}
                    />
                ) : (
                    searchEnabled && (
                        <UrlDataTableToolbar
                            table={table}
                            data={data}
                            showExportOptions={showExportOptions}
                            showViewOptions={showViewOptions}
                            columns={columns}
                            showSearchColumns={showSearchColumns}
                        />
                    )
                )}

                {isLoading ? (
                    <DataTableSkeleton columnCount={5} rowCount={5} showPagination showViewOptions={false} />
                ) : (
                    <>
                        <div className='overflow-hidden rounded-md border'>
                            <div className={cn(mode === 'callback' && 'relative max-h-[520px] overflow-auto', tableContainerClassName)}>
                                <Table
                                    className={cn(
                                        mode === 'callback' ? 'min-w-full table-fixed border-separate border-spacing-0' : 'w-full',
                                        compact && 'text-[11px]'
                                    )}>
                                    {mode === 'callback' && (
                                        <colgroup>
                                            {table.getAllLeafColumns().map((col) => (
                                                <col key={col.id} style={{ width: col.getSize() }} />
                                            ))}
                                        </colgroup>
                                    )}

                                    <TableHeader className='grid-header-row'>
                                        {table.getHeaderGroups().map((headerGroup) => (
                                            <TableRow
                                                key={headerGroup.id}
                                                className={cn('hover:bg-transparent', mode === 'callback' && 'border-none')}>
                                                {headerGroup.headers.map((header) => (
                                                    <TableHead
                                                        key={header.id}
                                                        colSpan={header.colSpan}
                                                        className={cn('grid-header-cell top-0 z-10', mode === 'callback' && 'sticky')}
                                                        style={{
                                                            ...getCommonPinningStyles({ column: header.column }),
                                                            width:
                                                                mode === 'url' && header.column.getSize() !== 150
                                                                    ? header.column.getSize()
                                                                    : undefined
                                                        }}>
                                                        {header.isPlaceholder
                                                            ? null
                                                            : flexRender(header.column.columnDef.header, header.getContext())}
                                                    </TableHead>
                                                ))}
                                            </TableRow>
                                        ))}
                                    </TableHeader>

                                    <TableBody>
                                        {visibleRows.length > 0 ? (
                                            visibleRows.map((row) => (
                                                <TableRow
                                                    key={row.id}
                                                    data-state={row.getIsSelected()}
                                                    className={mode === 'callback' ? 'border-b' : undefined}>
                                                    {row.getVisibleCells().map((cell) => (
                                                        <TableCell
                                                            key={cell.id}
                                                            className={cn('whitespace-nowrap', mode === 'callback' && 'border-b')}
                                                            style={{
                                                                ...getCommonPinningStyles({ column: cell.column }),
                                                                width:
                                                                    mode === 'url' && cell.column.getSize() !== 150
                                                                        ? cell.column.getSize()
                                                                        : undefined
                                                            }}>
                                                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                                        </TableCell>
                                                    ))}
                                                </TableRow>
                                            ))
                                        ) : (
                                            <TableRow>
                                                <TableCell colSpan={table.getAllColumns().length} className='h-24 text-center'>
                                                    <div className='flex flex-col items-center justify-center space-y-2'>
                                                        <p className='font-medium text-muted-foreground'>
                                                            {searchQuery ? `No results found for "${searchQuery}"` : noDataTitle}
                                                        </p>
                                                        {searchQuery ? (
                                                            <p className='text-muted-foreground text-sm'>
                                                                Try adjusting your search or filters
                                                            </p>
                                                        ) : (
                                                            noDataDescription && (
                                                                <p className='text-muted-foreground text-sm'>{noDataDescription}</p>
                                                            )
                                                        )}
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>

                        {paginationEnabled && (
                            <MSPaginationControls
                                table={table}
                                effectiveTotal={resolvedTotal}
                                paginationState={paginationState}
                                pageSizeOptions={pageSizeOptions}
                                totalPages={totalPages}
                                activePage={activePage}
                            />
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

function MSPaginationControls<TData>({
    table,
    effectiveTotal,
    paginationState,
    pageSizeOptions,
    totalPages,
    activePage
}: {
    table: TanStackTable<TData>;
    effectiveTotal: number;
    paginationState: PaginationState;
    pageSizeOptions: number[];
    totalPages: number;
    activePage: number;
}) {
    const getPageRange = (): Array<number | '...'> => {
        if (totalPages <= 7) {
            return Array.from({ length: totalPages }, (_, i) => i + 1);
        }
        if (activePage <= 3) {
            return [1, 2, 3, 4, '...', totalPages - 2, totalPages - 1, totalPages];
        }
        if (activePage >= totalPages - 2) {
            return [1, 2, 3, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
        }
        return [1, 2, '...', activePage - 1, activePage, activePage + 1, '...', totalPages - 1, totalPages];
    };

    const selectedRowsCount = Object.values(table.getState().rowSelection).filter(Boolean).length;

    return (
        <div className='flex flex-col gap-2.5'>
            <div className='flex w-full flex-col-reverse items-center justify-between gap-4 overflow-auto p-1 sm:flex-row sm:gap-8'>
                {selectedRowsCount > 0 ? (
                    <div className='flex-1 whitespace-nowrap text-muted-foreground text-sm'>
                        {selectedRowsCount} of {effectiveTotal || table.getFilteredRowModel().rows.length} row(s) selected.
                    </div>
                ) : (
                    <div className='pagination-info'>
                        {effectiveTotal > 0 ? (
                            <>
                                Showing{' '}
                                <span className='pagination-number'>{paginationState.pageIndex * paginationState.pageSize + 1}</span> to{' '}
                                <span className='pagination-number'>
                                    {Math.min((paginationState.pageIndex + 1) * paginationState.pageSize, effectiveTotal)}
                                </span>{' '}
                                of <span className='pagination-number'>{effectiveTotal}</span> entries
                            </>
                        ) : (
                            'No entries found'
                        )}
                    </div>
                )}

                <div className='pagination-size-container'>
                    <p className='whitespace-nowrap font-semibold text-[11px] text-slate-500 uppercase tracking-wider'>Rows per page</p>
                    <Select
                        value={`${paginationState.pageSize}`}
                        onValueChange={(value) => {
                            table.setPageSize(Number(value));
                        }}
                        searchable={false}>
                        <SelectTrigger className='h-7 w-[70px] rounded-full border-none bg-white/50 shadow-none focus:ring-0'>
                            <SelectValue placeholder={paginationState.pageSize} />
                        </SelectTrigger>
                        <SelectContent side='top' className='rounded-xl border-slate-100 shadow-xl'>
                            {pageSizeOptions.map((option) => (
                                <SelectItem key={option} value={`${option}`} className='rounded-lg'>
                                    {option}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className='flex items-center space-x-2'>
                    <div className='pagination-bar'>
                        <Button
                            type='button'
                            aria-label='Go to first page'
                            variant='ghost'
                            size='icon'
                            className='h-8 w-8 rounded-full p-0'
                            onClick={() => table.setPageIndex(0)}
                            disabled={!table.getCanPreviousPage()}>
                            <DoubleArrowLeftIcon className='h-4 w-4' />
                        </Button>
                        <Button
                            type='button'
                            aria-label='Go to previous page'
                            variant='ghost'
                            size='icon'
                            className='h-8 w-8 rounded-full p-0'
                            onClick={() => table.previousPage()}
                            disabled={!table.getCanPreviousPage()}>
                            <ChevronLeftIcon className='h-4 w-4' />
                        </Button>

                        {totalPages > 1 &&
                            getPageRange().map((page, index) => {
                                if (page === '...') {
                                    return (
                                        <span key={`dots-${index}`} className='px-2 text-slate-400'>
                                            ...
                                        </span>
                                    );
                                }
                                return (
                                    <button
                                        key={page}
                                        type='button'
                                        onClick={() => table.setPageIndex(page - 1)}
                                        className={cn('pagination-item', activePage === page && 'pagination-item-active')}>
                                        {page}
                                    </button>
                                );
                            })}

                        <Button
                            type='button'
                            aria-label='Go to next page'
                            variant='ghost'
                            size='icon'
                            className='h-8 w-8 rounded-full p-0'
                            onClick={() => table.nextPage()}
                            disabled={!table.getCanNextPage()}>
                            <ChevronRightIcon className='h-4 w-4' />
                        </Button>
                        <Button
                            type='button'
                            aria-label='Go to last page'
                            variant='ghost'
                            size='icon'
                            className='h-8 w-8 rounded-full p-0'
                            onClick={() => table.setPageIndex(totalPages - 1)}
                            disabled={!table.getCanNextPage()}>
                            <DoubleArrowRightIcon className='h-4 w-4' />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
