'use client';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { DoubleArrowLeftIcon, DoubleArrowRightIcon } from '@radix-ui/react-icons';
import {
    type ColumnDef,
    type HeaderContext,
    type PaginationState,
    type SortingState,
    flexRender,
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable
} from '@tanstack/react-table';
import { ChevronLeftIcon, ChevronRightIcon, RefreshCw, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

interface StudentCredentialsTableProps<TData> {
    columns: ColumnDef<TData>[];
    data: TData[];
    isLoading?: boolean;
    initialPageSize?: number;
    getRowId?: (originalRow: TData, index: number) => string;
    onRowSelectionChange?: (selectedRows: TData[]) => void;
    selectionColumnId?: string;
}

const PAGE_SIZE_OPTIONS = [10, 20, 30, 40, 50];

export function StudentCredentialsTable<TData>({
    columns,
    data,
    isLoading = false,
    initialPageSize = 10,
    getRowId,
    onRowSelectionChange,
    selectionColumnId = 'select'
}: StudentCredentialsTableProps<TData>) {
    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: PAGE_SIZE_OPTIONS.includes(initialPageSize) ? initialPageSize : 10
    });
    const [sorting, setSorting] = useState<SortingState>([]);
    const [globalFilter, setGlobalFilter] = useState('');
    const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});

    useEffect(() => {
        setPagination((prev) => ({ ...prev, pageIndex: 0 }));
        setRowSelection({});
        onRowSelectionChange?.([]);
    }, [data]);

    const columnsWithAllRowsSelection = useMemo(
        () =>
            columns.map((column) =>
                column.id === selectionColumnId
                    ? {
                          ...column,
                          id: selectionColumnId,
                          header: ({ table }: HeaderContext<TData, unknown>) => {
                              const rows = table.getFilteredRowModel().rows;
                              const selectedCount = rows.filter((row) => row.getIsSelected()).length;
                              const allSelected = rows.length > 0 && selectedCount === rows.length;

                              return (
                                  <Checkbox
                                      checked={allSelected || (selectedCount > 0 && 'indeterminate')}
                                      onCheckedChange={(checked) =>
                                          table.setRowSelection((selection) => {
                                              const nextSelection = { ...selection };
                                              for (const row of rows) {
                                                  if (checked) {
                                                      nextSelection[row.id] = true;
                                                  } else {
                                                      delete nextSelection[row.id];
                                                  }
                                              }
                                              return nextSelection;
                                          })
                                      }
                                      aria-label='Select all rows'
                                  />
                              );
                          }
                      }
                    : column
            ),
        [columns, selectionColumnId]
    );

    const table = useReactTable({
        data,
        columns: columnsWithAllRowsSelection,
        getRowId,
        autoResetPageIndex: false,
        state: {
            pagination,
            sorting,
            globalFilter,
            rowSelection
        },
        onPaginationChange: (updater) => {
            setPagination((prev) => (typeof updater === 'function' ? updater(prev) : updater));
        },
        onSortingChange: (updater) => {
            setSorting((prev) => (typeof updater === 'function' ? updater(prev) : updater));
            setPagination((prev) => ({ ...prev, pageIndex: 0 }));
        },
        onGlobalFilterChange: (value) => {
            setGlobalFilter(String(value ?? ''));
            setPagination((prev) => ({ ...prev, pageIndex: 0 }));
        },
        onRowSelectionChange: (updater) => {
            const next = typeof updater === 'function' ? updater(rowSelection) : updater;
            setRowSelection(next);
            if (onRowSelectionChange) {
                const selected = table
                    .getCoreRowModel()
                    .rows.filter((r) => next[r.id])
                    .map((r) => r.original);
                onRowSelectionChange(selected);
            }
        },
        globalFilterFn: (row, columnId, filterValue) => {
            const value = row.getValue(columnId);
            if (value == null) return false;
            return String(value).toLowerCase().includes(String(filterValue).toLowerCase());
        },
        getCoreRowModel: getCoreRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel()
    });

    if (isLoading) {
        return (
            <div className='flex flex-col items-center justify-center space-y-4 py-12'>
                <RefreshCw className='h-8 w-8 animate-spin text-secondary' />
                <p className='text-muted-foreground text-sm'>Loading data...</p>
            </div>
        );
    }

    const filteredTotal = table.getFilteredRowModel().rows.length;
    const totalPages = Math.max(1, table.getPageCount());
    const currentPage = pagination.pageIndex + 1;
    const rows = table.getRowModel().rows;

    const getPageRange = (): (number | '...')[] => {
        if (totalPages <= 7) {
            return Array.from({ length: totalPages }, (_, i) => i + 1);
        }
        if (currentPage <= 3) {
            return [1, 2, 3, 4, '...', totalPages - 2, totalPages - 1, totalPages];
        }
        if (currentPage >= totalPages - 2) {
            return [1, 2, 3, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
        }
        return [1, 2, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages - 1, totalPages];
    };

    return (
        <div className='w-full space-y-3 bg-card'>
            {/* Search Toolbar */}
            <div className='flex items-center justify-between gap-2'>
                <div className='relative w-full max-w-sm'>
                    <Search className='pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted-foreground' />
                    <Input
                        placeholder='Search...'
                        value={globalFilter}
                        onChange={(e) => table.setGlobalFilter(e.target.value)}
                        className='h-9 pr-8 pl-9'
                    />
                    {globalFilter && (
                        <button
                            type='button'
                            onClick={() => table.setGlobalFilter('')}
                            className='absolute top-2.5 right-2.5 text-muted-foreground hover:text-foreground'
                            aria-label='Clear search'>
                            <X className='h-4 w-4' />
                        </button>
                    )}
                </div>
            </div>

            {/* Table */}
            <div className='overflow-x-auto rounded-md border'>
                <Table className='w-full'>
                    <TableHeader className='grid-header-row'>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id} className='hover:bg-transparent'>
                                {headerGroup.headers.map((header) => (
                                    <TableHead key={header.id} colSpan={header.colSpan} className='grid-header-cell top-0 z-10'>
                                        {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                                    </TableHead>
                                ))}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {rows.length > 0 ? (
                            rows.map((row) => (
                                <TableRow key={row.id} data-state={row.getIsSelected()}>
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell key={cell.id} className='whitespace-nowrap'>
                                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={columns.length} className='h-24 text-center text-muted-foreground'>
                                    {globalFilter ? `No results found for "${globalFilter}"` : 'No results.'}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Pagination */}
            <div className='flex w-full flex-col-reverse items-center justify-between gap-4 overflow-auto p-1 sm:flex-row sm:gap-8'>
                {table.getFilteredSelectedRowModel().rows.length > 0 ? (
                    <div className='flex-1 whitespace-nowrap text-muted-foreground text-sm'>
                        {table.getFilteredSelectedRowModel().rows.length} of {filteredTotal} row(s) selected.
                    </div>
                ) : (
                    <div className='pagination-info'>
                        {filteredTotal > 0 ? (
                            <>
                                Showing <span className='pagination-number'>{pagination.pageIndex * pagination.pageSize + 1}</span> to{' '}
                                <span className='pagination-number'>
                                    {Math.min((pagination.pageIndex + 1) * pagination.pageSize, filteredTotal)}
                                </span>{' '}
                                of <span className='pagination-number'>{filteredTotal}</span> entries
                            </>
                        ) : (
                            'No entries found'
                        )}
                    </div>
                )}

                <div className='pagination-size-container'>
                    <p className='whitespace-nowrap font-semibold text-[11px] text-slate-500 uppercase tracking-wider'>Rows per page</p>
                    <Select
                        value={`${pagination.pageSize}`}
                        onValueChange={(value) => {
                            table.setPageSize(Number(value));
                            table.setPageIndex(0);
                        }}
                        searchable={false}>
                        <SelectTrigger className='h-7 w-[70px] rounded-full border-none bg-white/50 shadow-none focus:ring-0'>
                            <SelectValue placeholder={pagination.pageSize} />
                        </SelectTrigger>
                        <SelectContent side='top' className='rounded-xl border-slate-100 shadow-xl'>
                            {PAGE_SIZE_OPTIONS.map((size) => (
                                <SelectItem key={size} value={`${size}`} className='rounded-lg'>
                                    {size}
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
                            getPageRange().map((page, i) =>
                                page === '...' ? (
                                    <span key={`dots-${i}`} className='px-2 text-slate-400'>
                                        ...
                                    </span>
                                ) : (
                                    <button
                                        key={page}
                                        type='button'
                                        onClick={() => table.setPageIndex(page - 1)}
                                        className={cn('pagination-item', currentPage === page && 'pagination-item-active')}>
                                        {page}
                                    </button>
                                )
                            )}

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
