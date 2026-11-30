'use client';

import { Button } from '@/components/ui/button';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { IMobileMasterPage } from '@/types/super-admin/configuration-setting/mobilemasterpage';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Loader2, Pencil, Search, Trash2 } from 'lucide-react';

interface MobileMasterPageGridProps {
    data: IMobileMasterPage[];
    total: number;
    currentPage: number;
    pageSize: number;
    searchTerm: string;
    isLoading: boolean;
    onSearchChange: (value: string) => void;
    onPageChange: (page: number) => void;
    onEdit: (row: IMobileMasterPage) => void;
    editingRowId: number | null;
    onDelete: (row: IMobileMasterPage) => void;
}

export function MobileMasterPageGrid({
    data,
    total,
    currentPage,
    pageSize,
    searchTerm,
    isLoading,
    onSearchChange,
    onPageChange,
    onEdit,
    editingRowId,
    onDelete
}: MobileMasterPageGridProps) {
    const totalPages = Math.ceil(total / pageSize);
    const startIndex = (currentPage - 1) * pageSize;
    const normalizedSearchTerm = searchTerm.trim().toLocaleLowerCase();
    const filteredData = normalizedSearchTerm
        ? data.filter(
              (row) =>
                  row.ivrmmaP_AppPageName?.toLocaleLowerCase().includes(normalizedSearchTerm) ||
                  row.ivrmmaP_Displayname?.toLocaleLowerCase().includes(normalizedSearchTerm)
          )
        : data;

    const visiblePages = Array.from({ length: Math.min(5, totalPages) }, (_, index) => {
        if (currentPage <= 3) return index + 1;
        if (currentPage >= totalPages - 2) return totalPages - 4 + index;
        return currentPage - 2 + index;
    }).filter((page) => page > 0 && page <= totalPages);

    return (
        <CollapsibleSection
            title='Mobile App Master Pages'
            defaultOpen={true}
            variant='default'
            size='lg'
            contentClassName='pt-4 pb-6'
            className='shadow-lg transition-shadow duration-300 hover:shadow-xl'>
            <div className='mb-3 flex items-center justify-between gap-4'>
                <div className='relative w-full max-w-48'>
                    {isLoading ? (
                        <Loader2 className='-translate-y-1/2 absolute top-1/2 left-3 h-4 w-4 animate-spin text-muted-foreground' />
                    ) : (
                        <Search className='-translate-y-1/2 absolute top-1/2 left-3 h-4 w-4 text-muted-foreground' />
                    )}
                    <Input
                        placeholder='Search...'
                        value={searchTerm}
                        onChange={(event) => onSearchChange(event.target.value)}
                        className='h-8 border-slate-200 bg-white pl-9'
                    />
                </div>
            </div>

            <div className='overflow-hidden rounded-md border'>
                <Table>
                    <TableHeader className='grid-header-row'>
                        <TableRow>
                            <TableHead className='w-20'>Sl.No</TableHead>
                            <TableHead>Page Name</TableHead>
                            <TableHead>Page Displayname</TableHead>
                            <TableHead className='w-32 text-center'>Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredData.length > 0 ? (
                            filteredData.map((row, index) => (
                                <TableRow key={row.ivrmmaP_Id} className='transition-colors hover:bg-blue-50/30'>
                                    <TableCell>{startIndex + index + 1}</TableCell>
                                    <TableCell>{row.ivrmmaP_AppPageName}</TableCell>
                                    <TableCell>{row.ivrmmaP_Displayname}</TableCell>
                                    <TableCell className='text-center'>
                                        <div className='flex justify-center gap-2'>
                                            <Button
                                                variant='ghost'
                                                size='icon'
                                                onClick={() => onEdit(row)}
                                                disabled={editingRowId !== null}
                                                className='h-8 w-8 text-primary'
                                                title={editingRowId === row.ivrmmaP_Id ? 'Loading edit form...' : 'Edit'}
                                                aria-label={editingRowId === row.ivrmmaP_Id ? 'Loading edit form' : 'Edit'}>
                                                {editingRowId === row.ivrmmaP_Id ? (
                                                    <Loader2 className='h-4 w-4 animate-spin' />
                                                ) : (
                                                    <Pencil className='h-4 w-4' />
                                                )}
                                            </Button>
                                            <Button
                                                variant='ghost'
                                                size='icon'
                                                onClick={() => onDelete(row)}
                                                className='h-8 w-8 text-destructive'
                                                title='Delete'
                                                aria-label='Delete'>
                                                <Trash2 className='h-4 w-4' />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={4} className='h-24 text-center text-muted-foreground'>
                                    No master pages found.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            <div className='mt-3 flex flex-col-reverse items-center justify-between gap-4 overflow-auto p-1 sm:flex-row sm:gap-8'>
                <div className='pagination-info'>
                    {total > 0 ? (
                        <>
                            Showing <span className='pagination-number'>{startIndex + 1}</span> to{' '}
                            <span className='pagination-number'>{Math.min(startIndex + data.length, total)}</span> of{' '}
                            <span className='pagination-number'>{total}</span> entries
                        </>
                    ) : (
                        'No entries found'
                    )}
                </div>
                {totalPages > 1 && (
                    <div className='pagination-bar'>
                        <Button
                            aria-label='Go to first page'
                            variant='ghost'
                            size='icon'
                            className='h-8 w-8 rounded-full p-0'
                            onClick={() => onPageChange(1)}
                            disabled={currentPage === 1}>
                            <ChevronsLeft className='h-4 w-4' />
                        </Button>
                        <Button
                            aria-label='Go to previous page'
                            variant='ghost'
                            size='icon'
                            className='h-8 w-8 rounded-full p-0'
                            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                            disabled={currentPage === 1}>
                            <ChevronLeft className='h-4 w-4' />
                        </Button>
                        {visiblePages.map((page) => (
                            <button
                                key={page}
                                type='button'
                                onClick={() => onPageChange(page)}
                                className={`pagination-item ${currentPage === page ? 'pagination-item-active' : ''}`}>
                                {page}
                            </button>
                        ))}
                        <Button
                            aria-label='Go to next page'
                            variant='ghost'
                            size='icon'
                            className='h-8 w-8 rounded-full p-0'
                            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                            disabled={currentPage === totalPages}>
                            <ChevronRight className='h-4 w-4' />
                        </Button>
                        <Button
                            aria-label='Go to last page'
                            variant='ghost'
                            size='icon'
                            className='h-8 w-8 rounded-full p-0'
                            onClick={() => onPageChange(totalPages)}
                            disabled={currentPage === totalPages}>
                            <ChevronsRight className='h-4 w-4' />
                        </Button>
                    </div>
                )}
            </div>
        </CollapsibleSection>
    );
}
