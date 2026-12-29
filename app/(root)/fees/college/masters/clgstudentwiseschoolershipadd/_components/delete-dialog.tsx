'use client';

import { Button } from '@/components/ui/button';
import { AdaptiveBody, AdaptiveDialog, AdaptiveFooter } from '@/components/ui/extension/adaptive-dialog';
import { Label } from '@/components/ui/extension/field';
import { deleteScholarshipRecord } from '@/server/fees/college/masters/clgstudentwiseschoolershipadd';
import type { IClgScholarshipRecord } from '@/types/fees/college/masters/clgstudentwiseschoolershipadd';
import { Trash2 } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { toast } from 'sonner';

interface DeleteScholarshipDialogProps {
    record: IClgScholarshipRecord;
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
}

export const DeleteScholarshipDialog: React.FC<DeleteScholarshipDialogProps> = ({ record, isOpen, onClose, onSuccess }) => {
    const [isDeleting, setIsDeleting] = useState(false);

    const studentName = [
        record.amcsT_FirstName || record.AMCST_FirstName,
        record.amcsT_MiddleName || record.AMCST_MiddleName,
        record.amcsT_LastName || record.AMCST_LastName
    ]
        .filter(Boolean)
        .join(' ');

    const courseName = record.amcO_CourseName || record.AMCO_CourseName || 'N/A';
    const branchName = record.amB_BranchName || record.AMB_BranchName || 'N/A';
    const semName = record.amsE_SEMName || record.AMSE_SEMName || 'N/A';
    const headName = record.fmH_FeeName || record.FMH_FeeName || 'N/A';
    const amount = Number(record.fcsA_Amount ?? record.FCSA_Amount ?? 0);
    const fcsaId = Number(record.fcsA_Id ?? record.FCSA_Id ?? 0);
    const amcstId = Number(record.amcsT_Id ?? record.AMCST_Id ?? 0);

    const handleDelete = async () => {
        if (!fcsaId || !amcstId) {
            toast.error('Invalid record identifier for deletion.');
            return;
        }

        setIsDeleting(true);
        try {
            const res = await deleteScholarshipRecord({
                FCSA_Id: fcsaId,
                AMCST_Id: amcstId
            });

            if (res?.success || res?.returnval === 'true' || res?.data?.returnval === 'true') {
                toast.success('Record Deleted Successfully');
                onSuccess?.();
                onClose();
            } else if (res?.returnval === 'RecordExists' || res?.data?.returnval === 'RecordExists') {
                toast.error('Data has already been used in Transactions! Record cannot be deleted.');
            } else {
                toast.error(res?.message || 'Contact Administrator');
            }
        } catch (err: any) {
            console.error('Delete error:', err);
            toast.error(err?.message || 'Error occurred while deleting record.');
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <AdaptiveDialog title='Delete Scholarship Record' isOpen={isOpen} onClose={onClose}>
            <div className='space-y-4'>
                <AdaptiveBody className='space-y-3'>
                    <Label className='text-gray-700 text-sm leading-relaxed'>
                        Are you sure you want to delete this scholarship amount entry for <strong>{studentName || 'this student'}</strong>?
                    </Label>
                    <div className='space-y-1.5 rounded-lg border bg-gray-50 p-3 text-gray-600 text-xs'>
                        <p>
                            <span className='font-semibold text-gray-700'>Course & Branch:</span> {courseName} - {branchName} ({semName})
                        </p>
                        <p>
                            <span className='font-semibold text-gray-700'>Fee Head:</span> {headName}
                        </p>
                        <p>
                            <span className='font-semibold text-gray-700'>Scholarship Amount:</span> ₹{amount.toLocaleString('en-IN')}
                        </p>
                    </div>
                </AdaptiveBody>

                <AdaptiveFooter className='flex flex-col gap-2 sm:flex-row sm:justify-end'>
                    <Button type='button' variant='outline' onClick={onClose} disabled={isDeleting}>
                        Cancel
                    </Button>
                    <Button type='button' variant='destructive' onClick={handleDelete} disabled={isDeleting}>
                        <Trash2 className='mr-1.5 h-4 w-4' />
                        {isDeleting ? 'Deleting...' : 'Yes, Delete it'}
                    </Button>
                </AdaptiveFooter>
            </div>
        </AdaptiveDialog>
    );
};
