'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { IClgSeatDistributionRecord } from '@/types/college/transactions';
import { ArrowUpDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

interface SeatDistributionListProps {
    getSeatsdetails: IClgSeatDistributionRecord[];
    presentCountgrid: number;
    itemsPerPage: number;
}

export function SeatDistributionList({ getSeatsdetails, presentCountgrid, itemsPerPage }: SeatDistributionListProps) {
    const [searchValue, setSearchValue] = useState('');
    const [searcButton, setSearcButton] = useState(true);
    const [sortKey, setSortKey] = useState<string>('acscD_Id');
    const [sortReverse, setSortReverse] = useState<boolean>(true);
    const [currentPage, setCurrentPage] = useState<number>(1);

    const handleSort = (key: string) => {
        setSortReverse((prev) => (sortKey === key ? !prev : sortReverse));
        setSortKey(key);
    };

    const handleSearchChange = (value: string) => {
        setSearchValue(value);
        setCurrentPage(1);
        if (value !== '' && value !== null) {
            setSearcButton(false);
        } else {
            setSearcButton(true);
        }
    };

    const filteredRecords = useMemo(() => {
        const term = searchValue.toLowerCase();
        const filtered = getSeatsdetails.filter((obj) => {
            if (!term) return true;
            return (
                (obj.amcO_CourseName || '').toLowerCase().includes(term) ||
                (obj.amB_BranchName || '').toLowerCase().includes(term) ||
                (obj.amsE_SEMName || '').toLowerCase().includes(term) ||
                (obj.acQ_QuotaName || '').toLowerCase().includes(term) ||
                (obj.acqC_CategoryName || '').toLowerCase().includes(term) ||
                JSON.stringify(obj.acscD_SeatPer ?? '').includes(searchValue) ||
                JSON.stringify(obj.acscD_SeatNos ?? '').includes(searchValue)
            );
        });

        const sorted = [...filtered];
        if (sortKey && sortKey !== 'sno') {
            sorted.sort((a: any, b: any) => {
                const valA = a[sortKey] ?? '';
                const valB = b[sortKey] ?? '';
                if (typeof valA === 'number' && typeof valB === 'number') {
                    return sortReverse ? valB - valA : valA - valB;
                }
                const strA = String(valA).toLowerCase();
                const strB = String(valB).toLowerCase();
                if (strA < strB) return sortReverse ? 1 : -1;
                if (strA > strB) return sortReverse ? -1 : 1;
                return 0;
            });
        } else if (sortKey === 'sno' && sortReverse) {
            sorted.reverse();
        }

        return sorted;
    }, [getSeatsdetails, searchValue, sortKey, sortReverse]);

    const totalPages = Math.max(1, Math.ceil(filteredRecords.length / itemsPerPage));

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(1);
        }
    }, [currentPage, totalPages]);

    const paginatedRecords = useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage;
        return filteredRecords.slice(start, start + itemsPerPage);
    }, [filteredRecords, currentPage, itemsPerPage]);

    // Calculate visible page numbers (maxSize = 5)
    const pageNumbers = useMemo(() => {
        const maxSize = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxSize / 2));
        const endPage = Math.min(totalPages, startPage + maxSize - 1);
        if (endPage - startPage + 1 < maxSize) {
            startPage = Math.max(1, endPage - maxSize + 1);
        }
        const pages: number[] = [];
        for (let i = startPage; i <= endPage; i++) {
            pages.push(i);
        }
        return pages;
    }, [currentPage, totalPages]);

    return (
        <CollapsibleSection title='Seat Distribution List' defaultOpen={true} variant='default' size='lg' className='shadow-md'>
            <div className='space-y-4'>
                {/* Header Counts & Search */}
                <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
                    <div className='flex flex-wrap items-center gap-4'>
                        <div className='flex items-center gap-2 font-semibold text-sm'>
                            <span>Total Grid Records :</span>
                            <Badge variant='secondary'>{presentCountgrid}</Badge>
                        </div>
                        {searchValue !== '' && (
                            <div className='flex items-center gap-2 font-semibold text-sm'>
                                <span>Total Records Searched :</span>
                                <Badge variant='default'>{filteredRecords.length}</Badge>
                            </div>
                        )}
                    </div>

                    <div className='flex w-full items-center gap-1 sm:w-80'>
                        <Input
                            type='text'
                            value={searchValue}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            placeholder='search here...'
                        />
                        <Button
                            type='button'
                            variant='outline'
                            size='icon'
                            className='w-8 shrink-0'
                            disabled={searcButton}
                            aria-label='Search'>
                            <Search className='h-4 w-4' />
                        </Button>
                    </div>
                </div>

                {/* Table */}
                <div className='overflow-x-auto rounded-md border'>
                    <Table>
                        <TableHeader>
                            <TableRow className='bg-muted/50'>
                                <TableHead className='text-center'>
                                    <button
                                        type='button'
                                        onClick={() => handleSort('sno')}
                                        className='inline-flex items-center gap-1 font-semibold hover:text-primary'>
                                        SL. No.
                                        <ArrowUpDown className='h-3.5 w-3.5' />
                                    </button>
                                </TableHead>
                                <TableHead>
                                    <button
                                        type='button'
                                        onClick={() => handleSort('amcO_CourseName')}
                                        className='inline-flex items-center gap-1 font-semibold hover:text-primary'>
                                        Course
                                        <ArrowUpDown className='h-3.5 w-3.5' />
                                    </button>
                                </TableHead>
                                <TableHead>
                                    <button
                                        type='button'
                                        onClick={() => handleSort('amB_BranchName')}
                                        className='inline-flex items-center gap-1 font-semibold hover:text-primary'>
                                        Branch
                                        <ArrowUpDown className='h-3.5 w-3.5' />
                                    </button>
                                </TableHead>
                                <TableHead>
                                    <button
                                        type='button'
                                        onClick={() => handleSort('amsE_SEMName')}
                                        className='inline-flex items-center gap-1 font-semibold hover:text-primary'>
                                        Semester
                                        <ArrowUpDown className='h-3.5 w-3.5' />
                                    </button>
                                </TableHead>
                                <TableHead>
                                    <button
                                        type='button'
                                        onClick={() => handleSort('acQ_QuotaName')}
                                        className='inline-flex items-center gap-1 font-semibold hover:text-primary'>
                                        Quota
                                        <ArrowUpDown className='h-3.5 w-3.5' />
                                    </button>
                                </TableHead>
                                <TableHead>
                                    <button
                                        type='button'
                                        onClick={() => handleSort('acqC_CategoryName')}
                                        className='inline-flex items-center gap-1 font-semibold hover:text-primary'>
                                        Quota Category
                                        <ArrowUpDown className='h-3.5 w-3.5' />
                                    </button>
                                </TableHead>
                                <TableHead className='text-center'>
                                    <button
                                        type='button'
                                        onClick={() => handleSort('acscD_SeatPer')}
                                        className='inline-flex items-center gap-1 font-semibold hover:text-primary'>
                                        Percentage of Percentage
                                        <ArrowUpDown className='h-3.5 w-3.5' />
                                    </button>
                                </TableHead>
                                <TableHead className='text-center'>
                                    <button
                                        type='button'
                                        onClick={() => handleSort('acscD_SeatNos')}
                                        className='inline-flex items-center gap-1 font-semibold hover:text-primary'>
                                        Numbers Of Seats
                                        <ArrowUpDown className='h-3.5 w-3.5' />
                                    </button>
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedRecords.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} className='h-24 text-center text-muted-foreground'>
                                        No records found.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                paginatedRecords.map((user, index) => (
                                    <TableRow
                                        key={user.acscD_Id ?? `${user.amcO_CourseName}-${user.amB_BranchName}-${index}`}
                                        className={index % 2 === 1 ? 'bg-muted/20' : ''}>
                                        <TableCell className='text-center'>{itemsPerPage * (currentPage - 1) + index + 1}</TableCell>
                                        <TableCell className='break-words text-left'>{user.amcO_CourseName}</TableCell>
                                        <TableCell className='break-words text-left'>{user.amB_BranchName}</TableCell>
                                        <TableCell className='break-words text-left'>{user.amsE_SEMName}</TableCell>
                                        <TableCell className='break-words text-left'>{user.acQ_QuotaName}</TableCell>
                                        <TableCell className='break-words text-left'>{user.acqC_CategoryName}</TableCell>
                                        <TableCell className='break-words text-center'>{user.acscD_SeatPer}</TableCell>
                                        <TableCell className='break-words text-center'>{user.acscD_SeatNos}</TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>

                {/* Pagination Controls */}
                {filteredRecords.length > 0 && (
                    <div className='flex flex-wrap items-center justify-end gap-1.5 pt-2'>
                        <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            className='w-8 p-0'
                            disabled={currentPage === 1}
                            onClick={() => setCurrentPage(1)}
                            aria-label='First page'>
                            <ChevronsLeft className='h-4 w-4' />
                        </Button>
                        <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            className='w-8 p-0'
                            disabled={currentPage === 1}
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            aria-label='Previous page'>
                            <ChevronLeft className='h-4 w-4' />
                        </Button>
                        {pageNumbers.map((page) => (
                            <Button
                                key={page}
                                type='button'
                                variant={currentPage === page ? 'default' : 'outline'}
                                size='sm'
                                className='w-8 p-0'
                                onClick={() => setCurrentPage(page)}>
                                {page}
                            </Button>
                        ))}
                        <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            className='w-8 p-0'
                            disabled={currentPage === totalPages}
                            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                            aria-label='Next page'>
                            <ChevronRight className='h-4 w-4' />
                        </Button>
                        <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            className='w-8 p-0'
                            disabled={currentPage === totalPages}
                            onClick={() => setCurrentPage(totalPages)}
                            aria-label='Last page'>
                            <ChevronsRight className='h-4 w-4' />
                        </Button>
                    </div>
                )}
            </div>
        </CollapsibleSection>
    );
}
