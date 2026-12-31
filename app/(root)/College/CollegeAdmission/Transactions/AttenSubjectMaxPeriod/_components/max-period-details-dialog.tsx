'use client';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { IAttenSubjectMaxPeriodModalItem } from '@/types/college/transactions';
import { Loader2 } from 'lucide-react';

interface MaxPeriodDetailsDialogProps {
    open: boolean;
    onClose: () => void;
    items: IAttenSubjectMaxPeriodModalItem[];
    isLoading?: boolean;
    isToggling?: boolean;
    onToggleStatus: (item: IAttenSubjectMaxPeriodModalItem) => void;
}

export function MaxPeriodDetailsDialog({
    open,
    onClose,
    items,
    isLoading = false,
    isToggling = false,
    onToggleStatus
}: MaxPeriodDetailsDialogProps) {
    return (
        <Dialog open={open} onOpenChange={(nextOpen) => (!nextOpen ? onClose() : undefined)}>
            <DialogContent className='max-w-5xl'>
                <DialogHeader>
                    <DialogTitle>Attendance Subject Max Period</DialogTitle>
                </DialogHeader>

                <div className='max-h-[65vh] overflow-auto rounded-md border'>
                    {isLoading ? (
                        <div className='flex h-36 items-center justify-center text-muted-foreground text-sm'>
                            <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                            Loading subject max period details...
                        </div>
                    ) : (
                        <table className='w-full border-collapse text-sm'>
                            <thead className='bg-muted/60 font-semibold'>
                                <tr>
                                    <th className='border-b px-3 py-2.5 text-center'>SLNO</th>
                                    <th className='border-b px-3 py-2.5 text-center'>Academic Year</th>
                                    <th className='border-b px-3 py-2.5 text-left'>Course Name</th>
                                    <th className='border-b px-3 py-2.5 text-left'>Branch Name</th>
                                    <th className='border-b px-3 py-2.5 text-left'>Semester Name</th>
                                    <th className='border-b px-3 py-2.5 text-left'>Section Name</th>
                                    <th className='border-b px-3 py-2.5 text-left'>Subject Name</th>
                                    <th className='border-b px-3 py-2.5 text-center'>Max Period</th>
                                    <th className='border-b px-3 py-2.5 text-center'>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.length === 0 ? (
                                    <tr>
                                        <td colSpan={9} className='px-4 py-8 text-center text-muted-foreground'>
                                            No records found.
                                        </td>
                                    </tr>
                                ) : (
                                    items.map((usersem, index) => {
                                        const isActive = Boolean(usersem.acasmP_ActiveFlag);
                                        return (
                                            <tr
                                                key={`${usersem.acasmP_Id ?? usersem.ismS_SubjectName}-${index}`}
                                                className='border-b last:border-b-0 hover:bg-muted/30'>
                                                <td className='px-3 py-2 text-center'>{index + 1}</td>
                                                <td className='px-3 py-2 text-center'>{usersem.asmaY_Year}</td>
                                                <td className='px-3 py-2 text-left'>{usersem.amcO_CourseName}</td>
                                                <td className='px-3 py-2 text-left'>{usersem.amB_BranchName}</td>
                                                <td className='px-3 py-2 text-left'>{usersem.amsE_SEMName}</td>
                                                <td className='px-3 py-2 text-left'>{usersem.acmS_SectionName}</td>
                                                <td className='px-3 py-2 text-left'>{usersem.ismS_SubjectName}</td>
                                                <td className='px-3 py-2 text-center'>{usersem.acasmP_MaxPeriod}</td>
                                                <td className='px-3 py-2 text-center'>
                                                    <Button
                                                        type='button'
                                                        variant='link'
                                                        size='sm'
                                                        disabled={isToggling}
                                                        onClick={() => onToggleStatus(usersem)}
                                                        className={isActive ? 'h-auto p-0 text-red-600' : 'h-auto p-0 text-green-600'}>
                                                        {isActive ? 'Deactivate' : 'Activate'}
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
                    <Button type='button' variant='outline' onClick={onClose}>
                        Close
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
