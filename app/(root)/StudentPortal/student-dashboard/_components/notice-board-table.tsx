'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { DoubleArrowLeftIcon, DoubleArrowRightIcon } from '@radix-ui/react-icons';
import {
    type ColumnDef,
    type PaginationState,
    type SortingState,
    flexRender,
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable
} from '@tanstack/react-table';
import { ChevronLeftIcon, ChevronRightIcon, RotateCcw, Search, X } from 'lucide-react';
import { useState } from 'react';

interface NoticeBoardTableProps<TData, TValue> {
    columns: ColumnDef<TData, TValue>[];
    data: TData[];
    isLoading?: boolean;
    pageSizeOptions?: number[];
}

export function NoticeBoardTable<TData, TValue>({
    columns,
    data,
    isLoading = false,
    pageSizeOptions = [10, 20, 30, 40, 50]
}: NoticeBoardTableProps<TData, TValue>) {
    const [sorting, setSorting] = useState<SortingState>([]);
    const [globalFilter, setGlobalFilter] = useState('');
    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: pageSizeOptions[0] ?? 10
    });

    const table = useReactTable({
        data,
        columns,
        state: {
            sorting,
            globalFilter,
            pagination
        },
        onSortingChange: setSorting,
        onGlobalFilterChange: (value) => {
            setGlobalFilter(value);
            setPagination((prev) => ({ ...prev, pageIndex: 0 }));
        },
        onPaginationChange: setPagination,
        globalFilterFn: (row, columnId, filterValue) => {
            const value = row.getValue(columnId);
            if (value == null) return false;
            return String(value).toLowerCase().includes(String(filterValue).toLowerCase());
        },
        getCoreRowModel: getCoreRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        autoResetPageIndex: false
    });

    const filteredTotal = table.getFilteredRowModel().rows.length;
    const pageCount = Math.max(1, table.getPageCount());
    const currentPage = pagination.pageIndex + 1;
    const pageSize = pagination.pageSize;

    const getPageRange = (): (number | '...')[] => {
        if (pageCount <= 7) {
            return Array.from({ length: pageCount }, (_, i) => i + 1);
        }
        if (currentPage <= 3) {
            return [1, 2, 3, 4, '...', pageCount - 2, pageCount - 1, pageCount];
        }
        if (currentPage >= pageCount - 2) {
            return [1, 2, 3, '...', pageCount - 3, pageCount - 2, pageCount - 1, pageCount];
        }
        return [1, 2, '...', currentPage - 1, currentPage, currentPage + 1, '...', pageCount - 1, pageCount];
    };

    if (isLoading) {
        return (
            <div className='flex h-[160px] w-full flex-col items-center justify-center rounded-md border bg-muted/10'>
                <RotateCcw className='h-8 w-8 animate-spin text-primary' />
                <p className='mt-3 text-muted-foreground text-sm'>Loading notice board...</p>
            </div>
        );
    }

    return (
        <div className='w-full space-y-3'>
            <div className='relative w-full max-w-xs'>
                <Search className='-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 h-4 w-4 text-muted-foreground' />
                <Input
                    placeholder='Search..'
                    value={globalFilter}
                    onChange={(e) => {
                        setGlobalFilter(e.target.value);
                        setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                    }}
                    className='h-9 rounded-full pr-8 pl-9'
                />
                {globalFilter && (
                    <button
                        type='button'
                        aria-label='Clear search'
                        onClick={() => {
                            setGlobalFilter('');
                            setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                        }}
                        className='-translate-y-1/2 absolute top-1/2 right-2.5 text-muted-foreground hover:text-foreground'>
                        <X className='h-4 w-4' />
                    </button>
                )}
            </div>

            <div className='max-h-[55vh] overflow-auto rounded-md border'>
                <Table>
                    <TableHeader className='grid-header-row sticky top-0 z-10 bg-slate-50'>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id} className='hover:bg-transparent'>
                                {headerGroup.headers.map((header) => (
                                    <TableHead key={header.id} colSpan={header.colSpan} className='grid-header-cell'>
                                        {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                                    </TableHead>
                                ))}
                            </TableRow>
                        ))}
                    </TableHeader>

                    <TableBody>
                        {table.getRowModel().rows.length ? (
                            table.getRowModel().rows.map((row) => (
                                <TableRow key={row.id}>
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell key={cell.id} className='whitespace-normal'>
                                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={columns.length} className='h-24 text-center'>
                                    <div className='flex flex-col items-center justify-center space-y-1'>
                                        <p className='font-medium text-muted-foreground'>
                                            {globalFilter ? `No results found for "${globalFilter}"` : 'No results.'}
                                        </p>
                                    </div>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            <div className='flex w-full flex-col-reverse items-center justify-between gap-4 p-1 sm:flex-row sm:gap-8'>
                <div className='pagination-info'>
                    {filteredTotal > 0 ? (
                        <>
                            Showing <span className='pagination-number'>{pagination.pageIndex * pageSize + 1}</span>
                            to <span className='pagination-number'>{Math.min((pagination.pageIndex + 1) * pageSize, filteredTotal)}</span>
                            of <span className='pagination-number'>{filteredTotal}</span> entries
                        </>
                    ) : (
                        'No entries found'
                    )}
                </div>

                <div className='pagination-size-container'>
                    <p className='whitespace-nowrap font-semibold text-[11px] text-slate-500 uppercase tracking-wider'>Rows per page</p>
                    <Select
                        value={`${pageSize}`}
                        onValueChange={(value) => {
                            setPagination({ pageIndex: 0, pageSize: Number(value) });
                        }}
                        searchable={false}>
                        <SelectTrigger className='h-7 w-[70px] rounded-full border-none bg-white/50 shadow-none focus:ring-0'>
                            <SelectValue placeholder={pageSize} />
                        </SelectTrigger>
                        <SelectContent side='top' className='rounded-xl border-slate-100 shadow-xl'>
                            {pageSizeOptions.map((size) => (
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
                            aria-label='Go to first page'
                            variant='ghost'
                            size='icon'
                            className='h-8 w-8 rounded-full p-0'
                            onClick={() => table.setPageIndex(0)}
                            disabled={!table.getCanPreviousPage()}>
                            <DoubleArrowLeftIcon className='h-4 w-4' />
                        </Button>
                        <Button
                            aria-label='Go to previous page'
                            variant='ghost'
                            size='icon'
                            className='h-8 w-8 rounded-full p-0'
                            onClick={() => table.previousPage()}
                            disabled={!table.getCanPreviousPage()}>
                            <ChevronLeftIcon className='h-4 w-4' />
                        </Button>

                        {pageCount > 1 &&
                            getPageRange().map((page, idx) =>
                                page === '...' ? (
                                    <span key={`dots-${idx}`} className='px-2 text-slate-400'>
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
                            aria-label='Go to next page'
                            variant='ghost'
                            size='icon'
                            className='h-8 w-8 rounded-full p-0'
                            onClick={() => table.nextPage()}
                            disabled={!table.getCanNextPage()}>
                            <ChevronRightIcon className='h-4 w-4' />
                        </Button>
                        <Button
                            aria-label='Go to last page'
                            variant='ghost'
                            size='icon'
                            className='h-8 w-8 rounded-full p-0'
                            onClick={() => table.setPageIndex(pageCount - 1)}
                            disabled={!table.getCanNextPage()}>
                            <DoubleArrowRightIcon className='h-4 w-4' />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
