'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { IAttenLoginUserSavedRecord } from '@/types/college/transactions';
import { DoubleArrowLeftIcon, DoubleArrowRightIcon } from '@radix-ui/react-icons';
import { ArrowUpDown, ChevronLeftIcon, ChevronRightIcon, Eye, Pencil, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

interface SavedRecordsTableProps {
    data: IAttenLoginUserSavedRecord[];
    onViewSubjects: (row: IAttenLoginUserSavedRecord) => void;
    onEditUser: (row: IAttenLoginUserSavedRecord) => void;
    isEditingRow?: boolean;
}

type SortKey =
    | 'asmaY_Year'
    | 'hrmE_EmployeeFirstName'
    | 'amcO_CourseName'
    | 'amB_BranchName'
    | 'amsE_SEMName'
    | 'acmS_SectionName'
    | 'ismS_SubjectName';

const PAGE_SIZE_OPTIONS = [10, 20, 30, 40, 50];

export function SavedRecordsTable({ data, onViewSubjects, onEditUser, isEditingRow = false }: SavedRecordsTableProps) {
    const [searchValue, setSearchValue] = useState('');
    const [sortKey, setSortKey] = useState<SortKey | ''>('');
    const [reverse, setReverse] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    const filteredData = useMemo(() => {
        const q = searchValue.trim().toLowerCase();
        if (!q) return data;
        return data.filter((row) =>
            [
                row.asmaY_Year,
                row.hrmE_EmployeeFirstName,
                row.amcO_CourseName,
                row.amB_BranchName,
                row.amsE_SEMName,
                row.acmS_SectionName,
                row.ismS_SubjectName
            ].some((val) => val != null && String(val).toLowerCase().includes(q))
        );
    }, [data, searchValue]);

    const sortedData = useMemo(() => {
        if (!sortKey) return filteredData;
        return [...filteredData].sort((a, b) => {
            const valA = String(a[sortKey] ?? '');
            const valB = String(b[sortKey] ?? '');
            const cmp = valA.localeCompare(valB, undefined, { numeric: true, sensitivity: 'base' });
            return reverse ? -cmp : cmp;
        });
    }, [filteredData, sortKey, reverse]);

    const totalPages = Math.max(1, Math.ceil(sortedData.length / itemsPerPage));

    useEffect(() => {
        setCurrentPage(1);
    }, [searchValue, data]);

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(1);
        }
    }, [currentPage, totalPages]);

    const paginatedData = useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage;
        return sortedData.slice(start, start + itemsPerPage);
    }, [sortedData, currentPage, itemsPerPage]);

    const handleSort = (key: SortKey) => {
        if (sortKey === key) {
            setReverse((prev) => !prev);
        } else {
            setSortKey(key);
            setReverse(false);
        }
    };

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

    if (data.length === 0) return null;

    const renderSortHeader = (label: string, key: SortKey, centered = false) => (
        <button
            type='button'
            onClick={() => handleSort(key)}
            className={cn('inline-flex items-center gap-1 hover:text-primary', centered && 'justify-center')}>
            <span>{label}</span>
            <ArrowUpDown className='h-3.5 w-3.5' />
        </button>
    );

    return (
        <CollapsibleSection title='Attendance Login User Details' defaultOpen={true} variant='default' size='lg' className='shadow-lg'>
            <div className='space-y-4'>
                <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
                    <div className='flex flex-wrap items-center gap-4 text-sm'>
                        <div className='flex items-center gap-2'>
                            <span className='font-semibold'>Total Grid Records :</span>
                            <Badge variant='secondary'>{data.length}</Badge>
                        </div>
                        {searchValue.trim() !== '' && (
                            <div className='flex items-center gap-2'>
                                <span className='font-semibold'>Total Records Searched :</span>
                                <Badge variant='outline'>{filteredData.length}</Badge>
                            </div>
                        )}
                    </div>

                    <div className='relative w-full sm:w-64'>
                        <Search className='-translate-y-1/2 pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 text-muted-foreground' />
                        <Input
                            type='text'
                            value={searchValue}
                            onChange={(e) => setSearchValue(e.target.value)}
                            placeholder='search here...'
                            className='h-9 pl-8'
                        />
                    </div>
                </div>

                <div className='overflow-x-auto rounded-md border'>
                    <table className='w-full border-collapse text-sm'>
                        <thead className='bg-muted/60 font-semibold'>
                            <tr>
                                <th className='border-b px-3 py-2.5 text-center'>SL.No.</th>
                                <th className='border-b px-3 py-2.5 text-center'>{renderSortHeader('Academic Year', 'asmaY_Year', true)}</th>
                                <th className='border-b px-3 py-2.5 text-left'>
                                    {renderSortHeader('Staff Name', 'hrmE_EmployeeFirstName')}
                                </th>
                                <th className='border-b px-3 py-2.5 text-left'>{renderSortHeader('Course', 'amcO_CourseName')}</th>
                                <th className='border-b px-3 py-2.5 text-left'>{renderSortHeader('Branch', 'amB_BranchName')}</th>
                                <th className='border-b px-3 py-2.5 text-left'>{renderSortHeader('Semester', 'amsE_SEMName')}</th>
                                <th className='border-b px-3 py-2.5 text-left'>{renderSortHeader('Section', 'acmS_SectionName')}</th>
                                <th className='border-b px-3 py-2.5 text-center'>{renderSortHeader('Subjects', 'ismS_SubjectName', true)}</th>
                                <th className='border-b px-3 py-2.5 text-center'>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {paginatedData.length === 0 ? (
                                <tr>
                                    <td colSpan={9} className='px-4 py-8 text-center text-muted-foreground'>
                                        No matching records found.
                                    </td>
                                </tr>
                            ) : (
                                paginatedData.map((user, index) => (
                                    <tr
                                        key={`${user.acalU_Id}-${user.amcO_Id}-${user.amB_Id}-${user.amsE_Id}-${user.acmS_Id}-${index}`}
                                        className='border-b transition-colors last:border-b-0 odd:bg-muted/20 hover:bg-muted/40'>
                                        <td className='px-3 py-2 text-center'>{itemsPerPage * (currentPage - 1) + index + 1}</td>
                                        <td className='px-3 py-2 text-center'>{user.asmaY_Year}</td>
                                        <td className='px-3 py-2'>{user.hrmE_EmployeeFirstName}</td>
                                        <td className='px-3 py-2'>{user.amcO_CourseName}</td>
                                        <td className='px-3 py-2'>{user.amB_BranchName}</td>
                                        <td className='px-3 py-2'>{user.amsE_SEMName}</td>
                                        <td className='px-3 py-2'>{user.acmS_SectionName}</td>
                                        <td className='px-3 py-2 text-center'>
                                            <Button
                                                type='button'
                                                variant='ghost'
                                                size='icon'
                                                onClick={() => onViewSubjects(user)}
                                                title='View Mapped Subjects'>
                                                <Eye className='h-4 w-4 text-purple-600' />
                                            </Button>
                                        </td>
                                        <td className='px-3 py-2 text-center'>
                                            <Button
                                                type='button'
                                                variant='ghost'
                                                size='icon'
                                                disabled={isEditingRow}
                                                onClick={() => onEditUser(user)}
                                                title='Edit'>
                                                <Pencil className='h-4 w-4 text-primary' />
                                            </Button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <div className='flex w-full flex-col-reverse items-center justify-between gap-4 overflow-auto p-1 sm:flex-row sm:gap-8'>
                    <div className='pagination-info'>
                        {sortedData.length > 0 ? (
                            <>
                                Showing <span className='pagination-number'>{(currentPage - 1) * itemsPerPage + 1}</span> to{' '}
                                <span className='pagination-number'>{Math.min(currentPage * itemsPerPage, sortedData.length)}</span> of{' '}
                                <span className='pagination-number'>{sortedData.length}</span> entries
                            </>
                        ) : (
                            'No entries found'
                        )}
                    </div>

                    <div className='pagination-size-container'>
                        <p className='whitespace-nowrap font-semibold text-[11px] text-slate-500 uppercase tracking-wider'>Rows per page</p>
                        <Select
                            value={`${itemsPerPage}`}
                            onValueChange={(value) => {
                                setItemsPerPage(Number(value));
                                setCurrentPage(1);
                            }}
                            searchable={false}>
                            <SelectTrigger className='h-7 w-[70px] rounded-full border-none bg-white/50 shadow-none focus:ring-0'>
                                <SelectValue placeholder={itemsPerPage} />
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
                                onClick={() => setCurrentPage(1)}
                                disabled={currentPage <= 1}>
                                <DoubleArrowLeftIcon className='h-4 w-4' />
                            </Button>
                            <Button
                                type='button'
                                aria-label='Go to previous page'
                                variant='ghost'
                                size='icon'
                                className='h-8 w-8 rounded-full p-0'
                                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                disabled={currentPage <= 1}>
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
                                            onClick={() => setCurrentPage(page)}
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
                                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                disabled={currentPage >= totalPages}>
                                <ChevronRightIcon className='h-4 w-4' />
                            </Button>
                            <Button
                                type='button'
                                aria-label='Go to last page'
                                variant='ghost'
                                size='icon'
                                className='h-8 w-8 rounded-full p-0'
                                onClick={() => setCurrentPage(totalPages)}
                                disabled={currentPage >= totalPages}>
                                <DoubleArrowRightIcon className='h-4 w-4' />
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </CollapsibleSection>
    );
}
