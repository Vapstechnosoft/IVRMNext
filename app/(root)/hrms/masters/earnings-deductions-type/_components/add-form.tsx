'use client';

import { Button } from '@/components/ui/button';
import { InputText } from '@/components/ui/extension/input-text';
import { useMasterEmployeeEarningsDeductionsType } from '@/hooks/hrms/useMasters';
import { hrmsMasterSchemas } from '@/schemas/hrms/masters';
import { addOrUpdateMasterEmployeeEarningsDeductionsType } from '@/server/hrms/hrmsConfig/master/employee_EarningsDeductionType';
import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';
import { type SubmitHandler, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

type FormFields = z.infer<typeof hrmsMasterSchemas.employeeEarningsDeductionsType.add>;

interface AddEmployeeTypeFormProps {
    onSuccess?: () => void;
    className?: string;
}

export default function AddEmployeeTypeForm({ onSuccess, className = '' }: AddEmployeeTypeFormProps) {
    const { refetchAll } = useMasterEmployeeEarningsDeductionsType();

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting }
    } = useForm<FormFields>({
        resolver: zodResolver(hrmsMasterSchemas.employeeEarningsDeductionsType.add),
        mode: 'onChange'
    });

    const onSubmit: SubmitHandler<FormFields> = async (data) => {
        try {
            const payload = {
                hrmedT_Id: 0,
                hrmedT_EarnDedType: data.hrmedT_EarnDedType?.trim() || '',
                hrmedT_ActiveFlag: true
            };
            const response = await addOrUpdateMasterEmployeeEarningsDeductionsType(payload);

            if (response?.success) {
                toast.success(response?.message || 'Employee earnings/deductions type saved successfully');
                reset();
                refetchAll();
                onSuccess?.();
            } else {
                toast.error(response?.message || 'Failed to save employee earnings/deductions type');
            }
        } catch (error: any) {
            toast.error(error?.message || 'Failed to save employee earnings/deductions type');
        }
    };

    const handleReset = () => {
        reset();
    };

    return (
        <div className={`${className}`}>
            <form onSubmit={handleSubmit(onSubmit)} className='space-y-6'>
                <div className='space-y-4'>
                    <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                        <InputText
                            label='Employee Earnings/Deductions Type'
                            required
                            id='hrmedT_EarnDedType'
                            placeholder='Enter employee earnings/deductions type'
                            maxLength={50}
                            {...register('hrmedT_EarnDedType')}
                            error={errors.hrmedT_EarnDedType?.message}
                            className='transition-colors focus:ring-2 focus:ring-primary/20'
                        />
                    </div>
                </div>

                {/* Action Buttons */}
                <div className='flex flex-col gap-3 border-t pt-4 sm:flex-row sm:justify-start'>
                    <Button
                        type='button'
                        variant='outline'
                        onClick={handleReset}
                        disabled={isSubmitting}
                        className='order-2 w-fit transition-all duration-200 hover:scale-105 sm:order-1'>
                        Reset
                    </Button>
                    <Button
                        type='submit'
                        disabled={isSubmitting}
                        className='order-1 w-fit transition-all duration-200 hover:scale-105 sm:order-2'
                        isLoading={isSubmitting}
                        loadingText='Saving...'>
                        <div className='flex items-center'>
                            <Save className='mr-2 h-4 w-4' />
                            Save Employee Earnings/Deductions Type
                        </div>
                    </Button>
                </div>
            </form>
        </div>
    );
}
