'use client';

import { MasterViewDetails } from '@/components/ui/set-order/generic-set-order';
import React from 'react';
import type { IClgSubExamOrder } from '../types';

interface SetOrderModalProps {
    isOpen: boolean;
    onClose: () => void;
    data: IClgSubExamOrder[];
    onSave: (data: IClgSubExamOrder[]) => Promise<void>;
    isLoading?: boolean;
    isSaving?: boolean;
}

export function SetOrderModal({
    isOpen,
    onClose,
    data,
    onSave,
    isLoading = false,
    isSaving = false
}: SetOrderModalProps) {
    const handleSave = async (updatedData: IClgSubExamOrder[]) => {
        const processed = updatedData.map((item, index) => ({
            ...item,
            emsE_SubExamOrder: index + 1
        }));
        await onSave(processed);
    };

    return (
        <MasterViewDetails<IClgSubExamOrder>
            isOpen={isOpen}
            onClose={onClose}
            data={data}
            isLoading={isLoading}
            isSaving={isSaving}
            columns={[
                { key: 'id', label: 'SLNO', className: 'text-center w-16' },
                { key: 'emsE_SubExamName', label: 'Sub-Exam Name', className: 'text-left' },
                { key: 'emsE_SubExamCode', label: 'Sub-Exam Code', className: 'text-left' },
                { key: 'emsE_SubExamOrder', label: 'Sub-Exam Order', className: 'text-center w-28' }
            ]}
            onSave={handleSave}
            tableHeight='450px'
            title='MASTER Sub-Exams - Set Order'
        />
    );
}
