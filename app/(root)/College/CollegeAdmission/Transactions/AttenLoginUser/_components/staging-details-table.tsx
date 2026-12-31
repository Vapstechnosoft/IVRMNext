'use client';

import { Button } from '@/components/ui/button';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import type { IAttenLoginUserTempRow } from '@/types/college/transactions';
import { Loader2, Pencil, Save, Trash2, X } from 'lucide-react';

interface StagingDetailsTableProps {
    rows: IAttenLoginUserTempRow[];
    onEdit: (row: IAttenLoginUserTempRow, index: number) => void;
    onDelete: (row: IAttenLoginUserTempRow, index: number) => void;
    onSave: () => void;
    onCancel: () => void;
    isSaving?: boolean;
}

export function StagingDetailsTable({ rows, onEdit, onDelete, onSave, onCancel, isSaving = false }: StagingDetailsTableProps) {
    if (rows.length === 0) return null;

    return (
        <CollapsibleSection title='Details' defaultOpen={true} variant='outline' size='md' className='shadow-sm'>
            <div className='space-y-4'>
                <div className='overflow-x-auto rounded-md border'>
                    <table className='w-full border-collapse text-sm'>
                        <thead className='bg-muted/60 text-left font-semibold'>
                            <tr>
                                <th className='border-b px-3 py-2.5 text-center'>SL NO</th>
                                <th className='border-b px-3 py-2.5 text-center'>Academic Year</th>
                                <th className='border-b px-3 py-2.5'>Staff</th>
                                <th className='border-b px-3 py-2.5'>Course</th>
                                <th className='border-b px-3 py-2.5'>Branch</th>
                                <th className='border-b px-3 py-2.5'>Semester</th>
                                <th className='border-b px-3 py-2.5'>Section</th>
                                <th className='border-b px-3 py-2.5'>Subjects</th>
                                <th className='border-b px-3 py-2.5 text-center'>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((user, index) => (
                                <tr
                                    key={`${user.ASMAY_Id}-${user.HRME_Id}-${user.AMCO_Id}-${user.AMB_Id}-${user.AMSE_Id}-${user.ACMS_Id}`}
                                    className='border-b transition-colors last:border-b-0 hover:bg-muted/30'>
                                    <td className='px-3 py-2 text-center'>{index + 1}</td>
                                    <td className='px-3 py-2 text-center'>{user.ASMAY_Year}</td>
                                    <td className='px-3 py-2'>{user.HRME_EmployeeFirstName}</td>
                                    <td className='px-3 py-2'>{user.AMCO_CourseName}</td>
                                    <td className='px-3 py-2'>{user.AMB_BranchName}</td>
                                    <td className='px-3 py-2'>{user.AMSE_SEMName}</td>
                                    <td className='px-3 py-2'>{user.ACMS_SectionName}</td>
                                    <td className='px-3 py-2'>
                                        <div className='space-y-0.5'>
                                            {user.subjects.map((subject) => (
                                                <div key={subject.ISMS_Id}>{subject.ISMS_SubjectName}</div>
                                            ))}
                                        </div>
                                    </td>
                                    <td className='px-3 py-2 text-center'>
                                        <div className='flex items-center justify-center gap-1'>
                                            <Button
                                                type='button'
                                                variant='ghost'
                                                size='icon'
                                                onClick={() => onEdit(user, index)}
                                                title='Edit'>
                                                <Pencil className='h-4 w-4 text-primary' />
                                            </Button>
                                            <Button
                                                type='button'
                                                variant='ghost'
                                                size='icon'
                                                onClick={() => onDelete(user, index)}
                                                title='Delete'>
                                                <Trash2 className='h-4 w-4 text-destructive' />
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className='flex justify-center gap-3 border-t pt-4'>
                    <Button type='button' onClick={onSave} disabled={isSaving} className='min-w-[110px]'>
                        {isSaving ? <Loader2 className='mr-2 h-4 w-4 animate-spin' /> : <Save className='mr-2 h-4 w-4' />}
                        Save
                    </Button>
                    <Button type='button' variant='destructive' onClick={onCancel} disabled={isSaving} className='min-w-[110px]'>
                        <X className='mr-2 h-4 w-4' />
                        Cancel
                    </Button>
                </div>
            </div>
        </CollapsibleSection>
    );
}
