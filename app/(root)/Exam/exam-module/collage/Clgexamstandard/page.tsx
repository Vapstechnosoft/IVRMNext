'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { FormError, Label } from '@/components/ui/extension/field';
import { InputText } from '@/components/ui/extension/input-text';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from '@/components/ui/select';
import { Loader2, RefreshCw, RotateCcw, Save, Settings2 } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import Swal from 'sweetalert2';
import { getClgExamStandardDetails, saveClgExamStandard } from './actions';
import type { IClgExamStandard } from './types';

const defaultFormValues: IClgExamStandard = {
    exmConfig_Id: 0,
    exmConfig_RankingMethod: 'Dense',
    exmConfig_PromotionFlag: false,
    exmConfig_PassFailRankFlag: false,
    exmConfig_Recordsearchtype: 'Name',
    exmConfig_Remarks: 'General',
    exmConfig_GraceAplFlg: false,
    exmConfig_BonusAplFlag: false,
    exmConfig_MinAttAplFlag: false,
    exmConfig_MarksMultiply: false,
    exmConfig_NoOfDecimal: 2,
    exmConfig_GroupMarksToResultFlg: false,
    exmConfig_EnableFractionFlg: false,
    exmConfig_EntryDateRestFlg: false,
    exmConfig_AdmnoColumnDisplay: false,
    exmConfig_RegnoColumnDisplay: false,
    exmConfig_RollnoColumnDisplay: false,
    exmConfig_RoundoffFlag: false,
    exmConfig_NoOfDecimalValues: 0,
    exmConfig_PerRoundoffFlag: false,
    exmConfig_HallTicketFlg: false,
    exmConfig_FailBoldFlg: false,
    exmConfig_FailItalicFlg: false,
    exmConfig_FailUnderscoreFlg: false,
    exmConfig_FailColorFlg: '',
    exmConfig_AllSubjectAbsentFlg: false,
    exmConfig_FeeDefaulterDisplayFlg: false,
    exmConfig_AdmNoRegNoRollNo_DefaultFlag: 'Admno',
    exmConfig_FailRankFlg: false,
    exmConfig_ClassRankFlg: false,
    exmConfig_SecRankFlg: false,
    exmConfig_ClassPositionFlg: false,
    exmConfig_SectionPositionFlg: false,
    exmConfig_GroupwiseMarksFlg: false,
    exmConfig_PromSubjRoundoffFlag: false,
    exmConfig_SubjectwiseSecRankFlg: false,
    exmConfig_SubjectwiseClassRankFlg: false
};

const LEFT_CHECKBOXES: { name: keyof IClgExamStandard; label: string }[] = [
    { name: 'exmConfig_PromotionFlag', label: 'Promotion Flag' },
    { name: 'exmConfig_GraceAplFlg', label: 'Grace Flag' },
    { name: 'exmConfig_BonusAplFlag', label: 'Bonus Flag' },
    { name: 'exmConfig_MinAttAplFlag', label: 'Min. Attendance Flag' },
    { name: 'exmConfig_MarksMultiply', label: 'Marks Multiply Flag' },
    { name: 'exmConfig_EnableFractionFlg', label: 'Fraction Flag' },
    { name: 'exmConfig_PerRoundoffFlag', label: 'Percentage Round Off Flag' },
    { name: 'exmConfig_FailBoldFlg', label: 'Apply Bold For Fail' },
    { name: 'exmConfig_FailUnderscoreFlg', label: 'Apply Underline For Fail' },
    { name: 'exmConfig_ClassRankFlg', label: 'Class Rank Required' },
    { name: 'exmConfig_ClassPositionFlg', label: 'Class Position Required' },
    { name: 'exmConfig_FailRankFlg', label: 'Rank Required For Fail' }
];

const RIGHT_CHECKBOXES: { name: keyof IClgExamStandard; label: string }[] = [
    { name: 'exmConfig_GroupMarksToResultFlg', label: 'Group Marks To Result Flag' },
    { name: 'exmConfig_EntryDateRestFlg', label: 'Entry Date Rest Flag' },
    { name: 'exmConfig_AdmnoColumnDisplay', label: 'Adm.No Column Display' },
    { name: 'exmConfig_RegnoColumnDisplay', label: 'Reg.No Column Display' },
    { name: 'exmConfig_RollnoColumnDisplay', label: 'RollNo Column Display' },
    { name: 'exmConfig_RoundoffFlag', label: 'Round-Off Flag' },
    { name: 'exmConfig_HallTicketFlg', label: 'Class Wise Hallticket No Flag' },
    { name: 'exmConfig_FailItalicFlg', label: 'Apply Italic For Fail' },
    { name: 'exmConfig_AllSubjectAbsentFlg', label: 'All Subject Absent Flag' },
    { name: 'exmConfig_SecRankFlg', label: 'Section Rank Required' },
    { name: 'exmConfig_SectionPositionFlg', label: 'Section Position Required' },
    { name: 'exmConfig_GroupwiseMarksFlg', label: 'Group Wise Mark' }
];

function mapApiToForm(raw: any): IClgExamStandard {
    const ranking = raw.exmConfig_RankingMethod ?? raw.ExmConfig_RankingMethod;
    const remarks = raw.exmConfig_Remarks ?? raw.ExmConfig_Remarks;
    const failColor = raw.exmConfig_FailColorFlg ?? raw.ExmConfig_FailColorFlg;
    const defaultFlag =
        raw.exmConfig_AdmNoRegNoRollNo_DefaultFlag ?? raw.ExmConfig_AdmNoRegNoRollNo_DefaultFlag;

    return {
        createdDate: raw.createdDate ?? raw.CreatedDate,
        updatedDate: raw.updatedDate ?? raw.UpdatedDate,
        exmConfig_Id: Number(raw.exmConfig_Id ?? raw.ExmConfig_Id ?? 0),
        exmConfig_RankingMethod:
            ranking === 'Dense' || ranking === 'Standard' ? ranking : 'Dense',
        exmConfig_PromotionFlag: Boolean(raw.exmConfig_PromotionFlag ?? raw.ExmConfig_PromotionFlag),
        exmConfig_PassFailRankFlag: Boolean(
            raw.exmConfig_PassFailRankFlag ?? raw.ExmConfig_PassFailRankFlag
        ),
        exmConfig_Recordsearchtype:
            raw.exmConfig_Recordsearchtype ?? raw.ExmConfig_Recordsearchtype ?? 'Name',
        exmConfig_Remarks:
            remarks === 'General' || remarks === 'Studentwise' ? remarks : 'General',
        exmConfig_GraceAplFlg: Boolean(raw.exmConfig_GraceAplFlg ?? raw.ExmConfig_GraceAplFlg),
        exmConfig_BonusAplFlag: Boolean(raw.exmConfig_BonusAplFlag ?? raw.ExmConfig_BonusAplFlag),
        exmConfig_MinAttAplFlag: Boolean(raw.exmConfig_MinAttAplFlag ?? raw.ExmConfig_MinAttAplFlag),
        exmConfig_MarksMultiply: Boolean(raw.exmConfig_MarksMultiply ?? raw.ExmConfig_MarksMultiply),
        exmConfig_NoOfDecimal: Number(raw.exmConfig_NoOfDecimal ?? raw.ExmConfig_NoOfDecimal ?? 0),
        exmConfig_GroupMarksToResultFlg: Boolean(
            raw.exmConfig_GroupMarksToResultFlg ?? raw.ExmConfig_GroupMarksToResultFlg
        ),
        exmConfig_EnableFractionFlg: Boolean(
            raw.exmConfig_EnableFractionFlg ?? raw.ExmConfig_EnableFractionFlg
        ),
        exmConfig_EntryDateRestFlg: Boolean(
            raw.exmConfig_EntryDateRestFlg ?? raw.ExmConfig_EntryDateRestFlg
        ),
        exmConfig_AdmnoColumnDisplay: Boolean(
            raw.exmConfig_AdmnoColumnDisplay ?? raw.ExmConfig_AdmnoColumnDisplay
        ),
        exmConfig_RegnoColumnDisplay: Boolean(
            raw.exmConfig_RegnoColumnDisplay ?? raw.ExmConfig_RegnoColumnDisplay
        ),
        exmConfig_RollnoColumnDisplay: Boolean(
            raw.exmConfig_RollnoColumnDisplay ?? raw.ExmConfig_RollnoColumnDisplay
        ),
        exmConfig_RoundoffFlag: Boolean(raw.exmConfig_RoundoffFlag ?? raw.ExmConfig_RoundoffFlag),
        exmConfig_NoOfDecimalValues: Number(
            raw.exmConfig_NoOfDecimalValues ?? raw.ExmConfig_NoOfDecimalValues ?? 0
        ),
        exmConfig_PerRoundoffFlag: Boolean(
            raw.exmConfig_PerRoundoffFlag ?? raw.ExmConfig_PerRoundoffFlag
        ),
        exmConfig_HallTicketFlg: Boolean(raw.exmConfig_HallTicketFlg ?? raw.ExmConfig_HallTicketFlg),
        exmConfig_FailBoldFlg: Boolean(raw.exmConfig_FailBoldFlg ?? raw.ExmConfig_FailBoldFlg),
        exmConfig_FailItalicFlg: Boolean(raw.exmConfig_FailItalicFlg ?? raw.ExmConfig_FailItalicFlg),
        exmConfig_FailUnderscoreFlg: Boolean(
            raw.exmConfig_FailUnderscoreFlg ?? raw.ExmConfig_FailUnderscoreFlg
        ),
        exmConfig_FailColorFlg: failColor && failColor !== 'string' ? String(failColor) : '',
        exmConfig_AllSubjectAbsentFlg: Boolean(
            raw.exmConfig_AllSubjectAbsentFlg ?? raw.ExmConfig_AllSubjectAbsentFlg
        ),
        exmConfig_FeeDefaulterDisplayFlg: Boolean(
            raw.exmConfig_FeeDefaulterDisplayFlg ?? raw.ExmConfig_FeeDefaulterDisplayFlg
        ),
        exmConfig_AdmNoRegNoRollNo_DefaultFlag:
            defaultFlag && defaultFlag !== 'string' ? String(defaultFlag) : 'Admno',
        exmConfig_FailRankFlg: Boolean(raw.exmConfig_FailRankFlg ?? raw.ExmConfig_FailRankFlg),
        exmConfig_ClassRankFlg: Boolean(raw.exmConfig_ClassRankFlg ?? raw.ExmConfig_ClassRankFlg),
        exmConfig_SecRankFlg: Boolean(raw.exmConfig_SecRankFlg ?? raw.ExmConfig_SecRankFlg),
        exmConfig_ClassPositionFlg: Boolean(
            raw.exmConfig_ClassPositionFlg ?? raw.ExmConfig_ClassPositionFlg
        ),
        exmConfig_SectionPositionFlg: Boolean(
            raw.exmConfig_SectionPositionFlg ?? raw.ExmConfig_SectionPositionFlg
        ),
        exmConfig_GroupwiseMarksFlg: Boolean(
            raw.exmConfig_GroupwiseMarksFlg ?? raw.ExmConfig_GroupwiseMarksFlg
        ),
        exmConfig_PromSubjRoundoffFlag: Boolean(
            raw.exmConfig_PromSubjRoundoffFlag ?? raw.ExmConfig_PromSubjRoundoffFlag
        ),
        exmConfig_SubjectwiseSecRankFlg: Boolean(
            raw.exmConfig_SubjectwiseSecRankFlg ?? raw.ExmConfig_SubjectwiseSecRankFlg
        ),
        exmConfig_SubjectwiseClassRankFlg: Boolean(
            raw.exmConfig_SubjectwiseClassRankFlg ?? raw.ExmConfig_SubjectwiseClassRankFlg
        )
    };
}

export default function ClgExamStandardPage() {
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [loadedValues, setLoadedValues] = useState<IClgExamStandard>(defaultFormValues);

    const {
        control,
        handleSubmit,
        reset,
        watch,
        formState: { errors }
    } = useForm<IClgExamStandard>({
        defaultValues: defaultFormValues
    });

    const enableFraction = watch('exmConfig_EnableFractionFlg');
    const enableRoundOff = watch('exmConfig_RoundoffFlag');

    const loadData = useCallback(async () => {
        try {
            setIsLoading(true);
            const response = await getClgExamStandardDetails();

            if (response.success && response.data) {
                const mapped = mapApiToForm(response.data);
                setLoadedValues(mapped);
                reset(mapped);
            } else if (!response.success) {
                toast.error(response.message || 'Failed to load exam standard details');
            }
        } catch (error: any) {
            toast.error(error?.message || 'Error fetching exam standard details');
        } finally {
            setIsLoading(false);
        }
    }, [reset]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const onSubmit = async (formData: IClgExamStandard) => {
        try {
            setIsSaving(true);
            const response = await saveClgExamStandard({
                ...formData,
                exmConfig_NoOfDecimal: formData.exmConfig_EnableFractionFlg
                    ? Number(formData.exmConfig_NoOfDecimal || 0)
                    : 0,
                exmConfig_NoOfDecimalValues: formData.exmConfig_RoundoffFlag
                    ? Number(formData.exmConfig_NoOfDecimalValues || 0)
                    : 0
            });
            const resData = response?.data;

            if (resData?.returnval === true || (response.success && resData?.returnval !== false)) {
                await loadData();
                Swal.fire({
                    icon: 'success',
                    title: 'Success',
                    text: response?.message || 'Exam standard saved successfully'
                });
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'Failed',
                    text: response?.message || 'Failed to save exam standard'
                });
            }
        } catch (error: any) {
            toast.error(error?.message || 'Error saving exam standard');
        } finally {
            setIsSaving(false);
        }
    };

    const handleReset = () => {
        reset(loadedValues);
    };

    return (
        <div className='min-h-screen space-y-6 p-4 sm:p-6 lg:p-8'>
            {/* Page Header */}
            <div className='flex flex-col gap-2 border-b pb-2 sm:flex-row sm:items-center sm:justify-between'>
                <div>
                    <h1 className='font-bold text-2xl text-foreground tracking-tight'>
                        Exam Standard
                    </h1>
                    <p className='text-muted-foreground text-sm'>
                        Configure college exam ranking method, remarks mode, display flags, and formatting rules
                    </p>
                </div>

                <div className='flex items-center gap-2'>
                    <button
                        type='button'
                        onClick={() => loadData()}
                        disabled={isLoading}
                        className='inline-flex items-center gap-1.5 rounded-md border border-input bg-background px-3 py-1.5 font-medium text-xs shadow-sm transition-colors hover:bg-muted disabled:opacity-50'>
                        <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin text-primary' : ''}`} />
                        <span>Refresh</span>
                    </button>
                </div>
            </div>

            {/* Exam Standard Configuration Card */}
            <Card className='border shadow-sm'>
                <CardHeader className='border-b bg-muted/20 pb-4'>
                    <CardTitle className='flex items-center gap-2 font-semibold text-base'>
                        <Settings2 className='h-4 w-4 text-primary' />
                        <span>Exam Standard</span>
                    </CardTitle>
                </CardHeader>

                <CardContent className='pt-6'>
                    {isLoading ? (
                        <div className='flex flex-col items-center justify-center gap-2 py-16 text-muted-foreground'>
                            <Loader2 className='h-6 w-6 animate-spin text-primary' />
                            <span className='text-sm'>Loading exam standard configuration...</span>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit(onSubmit)} className='space-y-6'>
                            <div className='grid grid-cols-1 gap-8 lg:grid-cols-12'>
                                {/* Left Section: Radio Groups, Dropdowns, Fail Color */}
                                <div className='space-y-4 lg:col-span-6'>
                                    {/* Ranking Method */}
                                    <Controller
                                        name='exmConfig_RankingMethod'
                                        control={control}
                                        render={({ field }) => (
                                            <div className='flex flex-wrap items-center justify-around gap-4 rounded-md border bg-muted/20 px-4 py-2.5'>
                                                {[
                                                    { value: 'Dense', label: 'Dense Rank' },
                                                    { value: 'Standard', label: 'Standard Rank' }
                                                ].map((opt) => (
                                                    <label
                                                        key={opt.value}
                                                        className='flex cursor-pointer items-center gap-2 font-medium text-sm'>
                                                        <input
                                                            type='radio'
                                                            value={opt.value}
                                                            checked={field.value === opt.value}
                                                            onChange={() => field.onChange(opt.value)}
                                                            className='h-4 w-4 accent-primary'
                                                        />
                                                        <span>{opt.label}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        )}
                                    />

                                    {/* Remarks Mode */}
                                    <Controller
                                        name='exmConfig_Remarks'
                                        control={control}
                                        render={({ field }) => (
                                            <div className='flex flex-wrap items-center justify-around gap-4 rounded-md border bg-muted/20 px-4 py-2.5'>
                                                {[
                                                    { value: 'General', label: 'General Remarks' },
                                                    { value: 'Studentwise', label: 'Student wise Remarks' }
                                                ].map((opt) => (
                                                    <label
                                                        key={opt.value}
                                                        className='flex cursor-pointer items-center gap-2 font-medium text-sm'>
                                                        <input
                                                            type='radio'
                                                            value={opt.value}
                                                            checked={field.value === opt.value}
                                                            onChange={() => field.onChange(opt.value)}
                                                            className='h-4 w-4 accent-primary'
                                                        />
                                                        <span>{opt.label}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        )}
                                    />

                                    {/* Pass / Fail Condition */}
                                    <Controller
                                        name='exmConfig_PassFailRankFlag'
                                        control={control}
                                        render={({ field }) => (
                                            <div className='flex flex-wrap items-center justify-around gap-4 rounded-md border bg-muted/20 px-4 py-2.5'>
                                                <label className='flex cursor-pointer items-center gap-2 font-medium text-sm'>
                                                    <input
                                                        type='radio'
                                                        checked={!field.value}
                                                        onChange={() => field.onChange(false)}
                                                        className='h-4 w-4 accent-primary'
                                                    />
                                                    <span>Less Than Minimum Marks</span>
                                                </label>
                                                <label className='flex cursor-pointer items-center gap-2 font-medium text-sm'>
                                                    <input
                                                        type='radio'
                                                        checked={Boolean(field.value)}
                                                        onChange={() => field.onChange(true)}
                                                        className='h-4 w-4 accent-primary'
                                                    />
                                                    <span>Special Condition</span>
                                                </label>
                                            </div>
                                        )}
                                    />

                                    {/* Records Search Type */}
                                    <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4'>
                                        <Label
                                            htmlFor='exmConfig_Recordsearchtype'
                                            className='font-medium text-sm sm:w-48'>
                                            Records Search Type <span className='text-destructive'>*</span>
                                        </Label>
                                        <div className='flex-1'>
                                            <Controller
                                                name='exmConfig_Recordsearchtype'
                                                control={control}
                                                rules={{ required: 'Select Records Search Type' }}
                                                render={({ field }) => (
                                                    <Select
                                                        value={field.value || ''}
                                                        onValueChange={field.onChange}>
                                                        <SelectTrigger
                                                            id='exmConfig_Recordsearchtype'
                                                            className='w-full'>
                                                            <SelectValue placeholder='Select Search Type' />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value='Name'>Name</SelectItem>
                                                            <SelectItem value='AdmNo'>Admission No</SelectItem>
                                                            <SelectItem value='RollNo'>Roll No</SelectItem>
                                                            <SelectItem value='RegNo'>Reg No</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                )}
                                            />
                                            {errors.exmConfig_Recordsearchtype && (
                                                <FormError>{errors.exmConfig_Recordsearchtype.message}</FormError>
                                            )}
                                        </div>
                                    </div>

                                    {/* No Of Decimal (Fraction) */}
                                    {enableFraction && (
                                        <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4'>
                                            <Label
                                                htmlFor='exmConfig_NoOfDecimal'
                                                className='font-medium text-sm sm:w-48'>
                                                No Of Decimal(Fraction) <span className='text-destructive'>*</span>
                                            </Label>
                                            <div className='flex-1'>
                                                <Controller
                                                    name='exmConfig_NoOfDecimal'
                                                    control={control}
                                                    render={({ field }) => (
                                                        <Select
                                                            value={String(field.value ?? 2)}
                                                            onValueChange={(v) => field.onChange(Number(v))}>
                                                            <SelectTrigger
                                                                id='exmConfig_NoOfDecimal'
                                                                className='w-full'>
                                                                <SelectValue placeholder='Select Decimal' />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value='1'>1</SelectItem>
                                                                <SelectItem value='2'>2</SelectItem>
                                                                <SelectItem value='3'>3</SelectItem>
                                                                <SelectItem value='4'>4</SelectItem>
                                                            </SelectContent>
                                                        </Select>
                                                    )}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* No Of Decimal Values (Round-Off) */}
                                    {enableRoundOff && (
                                        <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4'>
                                            <Label
                                                htmlFor='exmConfig_NoOfDecimalValues'
                                                className='font-medium text-sm sm:w-48'>
                                                No Of Decimal Values
                                            </Label>
                                            <div className='flex-1'>
                                                <Controller
                                                    name='exmConfig_NoOfDecimalValues'
                                                    control={control}
                                                    render={({ field }) => (
                                                        <Select
                                                            value={String(field.value ?? 0)}
                                                            onValueChange={(v) => field.onChange(Number(v))}>
                                                            <SelectTrigger
                                                                id='exmConfig_NoOfDecimalValues'
                                                                className='w-full'>
                                                                <SelectValue placeholder='Select Decimal Values' />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value='0'>0</SelectItem>
                                                                <SelectItem value='1'>1</SelectItem>
                                                                <SelectItem value='2'>2</SelectItem>
                                                                <SelectItem value='3'>3</SelectItem>
                                                                <SelectItem value='4'>4</SelectItem>
                                                            </SelectContent>
                                                        </Select>
                                                    )}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* Apply Color For Fail */}
                                    <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4'>
                                        <Label
                                            htmlFor='exmConfig_FailColorFlg'
                                            className='font-medium text-sm sm:w-48'>
                                            Apply Color For Fail
                                        </Label>
                                        <div className='flex-1'>
                                            <Controller
                                                name='exmConfig_FailColorFlg'
                                                control={control}
                                                render={({ field }) => (
                                                    <InputText
                                                        id='exmConfig_FailColorFlg'
                                                        placeholder='Enter color for fail (e.g. red or #ff0000)'
                                                        value={field.value || ''}
                                                        onChange={field.onChange}
                                                    />
                                                )}
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Middle Column: Checkboxes */}
                                <div className='space-y-3 lg:col-span-3'>
                                    {LEFT_CHECKBOXES.map(({ name, label }) => (
                                        <Controller
                                            key={String(name)}
                                            name={name as any}
                                            control={control}
                                            render={({ field }) => (
                                                <label className='flex cursor-pointer items-center gap-2.5 text-sm font-medium transition-colors hover:text-primary'>
                                                    <Checkbox
                                                        checked={Boolean(field.value)}
                                                        onCheckedChange={(checked) =>
                                                            field.onChange(checked === true)
                                                        }
                                                    />
                                                    <span>{label}</span>
                                                </label>
                                            )}
                                        />
                                    ))}
                                </div>

                                {/* Right Column: Checkboxes */}
                                <div className='space-y-3 lg:col-span-3'>
                                    {RIGHT_CHECKBOXES.map(({ name, label }) => (
                                        <Controller
                                            key={String(name)}
                                            name={name as any}
                                            control={control}
                                            render={({ field }) => (
                                                <label className='flex cursor-pointer items-center gap-2.5 text-sm font-medium transition-colors hover:text-primary'>
                                                    <Checkbox
                                                        checked={Boolean(field.value)}
                                                        onCheckedChange={(checked) =>
                                                            field.onChange(checked === true)
                                                        }
                                                    />
                                                    <span>{label}</span>
                                                </label>
                                            )}
                                        />
                                    ))}
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className='flex flex-wrap items-center justify-center gap-3 border-t pt-4'>
                                <Button
                                    type='submit'
                                    disabled={isSaving}
                                    className='w-auto min-w-[110px] gap-2'>
                                    {isSaving ? (
                                        <>
                                            <Loader2 className='h-4 w-4 animate-spin' />
                                            <span>Saving...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Save className='h-4 w-4' />
                                            <span>Save</span>
                                        </>
                                    )}
                                </Button>

                                <Button
                                    type='button'
                                    variant='outline'
                                    onClick={handleReset}
                                    disabled={isSaving}
                                    className='w-auto min-w-[110px] gap-2'>
                                    <RotateCcw className='h-4 w-4' />
                                    <span>Reset</span>
                                </Button>
                            </div>
                        </form>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
