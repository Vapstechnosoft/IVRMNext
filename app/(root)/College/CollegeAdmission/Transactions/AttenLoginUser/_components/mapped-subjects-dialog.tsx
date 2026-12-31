'use client';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { IAttenLoginUserMappedSubject } from '@/types/college/transactions';
import { ArrowUpDown, Loader2, ToggleLeft, ToggleRight } from 'lucide-react';
import { useMemo, useState } from 'react';

interface MappedSubjectsDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    subjects: IAttenLoginUserMappedSubject[];
    isLoading?: boolean;
    isToggling?: boolean;
    onToggleStatus: (subject: IAttenLoginUserMappedSubject) => void;
}

export function MappedSubjectsDialog({
    open,
    onOpenChange,
    subjects,
    isLoading = false,
    isToggling = false,
    onToggleStatus
}: MappedSubjectsDialogProps) {
    const [sortAsc, setSortAsc] = useState(true);
    const [hasSorted, setHasSorted] = useState(false);

    const sortedSubjects = useMemo(() => {
        if (!hasSorted) return subjects;
        return [...subjects].sort((a, b) => {
            const nameA = String(a.ismS_SubjectName ?? '');
            const nameB = String(b.ismS_SubjectName ?? '');
            return sortAsc ? nameA.localeCompare(nameB) : nameB.localeCompare(nameA);
        });
    }, [subjects, sortAsc, hasSorted]);

    const handleSortSubject = () => {
        if (!hasSorted) {
            setHasSorted(true);
            setSortAsc(true);
        } else {
            setSortAsc((prev) => !prev);
        }
    };

    const handleClose = () => {
        setHasSorted(false);
        setSortAsc(true);
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={(nextOpen) => (!nextOpen ? handleClose() : onOpenChange(true))}>
            <DialogContent className='max-w-2xl'>
                <DialogHeader>
                    <DialogTitle>Mapped Subjects</DialogTitle>
                </DialogHeader>

                <div className='max-h-[60vh] overflow-y-auto rounded-md border'>
                    {isLoading ? (
                        <div className='flex h-36 items-center justify-center text-muted-foreground text-sm'>
                            <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                            Loading mapped subjects...
                        </div>
                    ) : (
                        <table className='w-full border-collapse text-sm'>
                            <thead className='bg-muted/60 font-semibold'>
                                <tr>
                                    <th className='w-20 border-b px-3 py-2.5 text-center'>SL.NO.</th>
                                    <th className='border-b px-3 py-2.5 text-left'>
                                        <button
                                            type='button'
                                            onClick={handleSortSubject}
                                            className='inline-flex items-center gap-1 hover:text-primary'>
                                            <span>Subject Name</span>
                                            <ArrowUpDown className='h-3.5 w-3.5' />
                                        </button>
                                    </th>
                                    <th className='w-28 border-b px-3 py-2.5 text-center'>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sortedSubjects.length === 0 ? (
                                    <tr>
                                        <td colSpan={3} className='px-4 py-8 text-center text-muted-foreground'>
                                            No mapped subjects found.
                                        </td>
                                    </tr>
                                ) : (
                                    sortedSubjects.map((subject, index) => {
                                        const isActive = Boolean(subject.acalD_ActiveFlag);
                                        return (
                                            <tr
                                                key={`${subject.ismS_Id ?? subject.ismS_SubjectName}-${index}`}
                                                className='border-b last:border-b-0 hover:bg-muted/30'>
                                                <td className='px-3 py-2 text-center'>{index + 1}</td>
                                                <td className='px-3 py-2'>{subject.ismS_SubjectName}</td>
                                                <td className='px-3 py-2 text-center'>
                                                    <Button
                                                        type='button'
                                                        variant='ghost'
                                                        size='icon'
                                                        disabled={isToggling}
                                                        onClick={() => onToggleStatus(subject)}
                                                        title={isActive ? 'Deactivate Now' : 'Activate Now'}>
                                                        {isActive ? (
                                                            <ToggleRight className='h-5 w-5 text-green-600' />
                                                        ) : (
                                                            <ToggleLeft className='h-5 w-5 text-red-600' />
                                                        )}
                                                    </Button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    )}
                </div>

                <DialogFooter>
                    <Button type='button' variant='outline' onClick={handleClose}>
                        Close
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
