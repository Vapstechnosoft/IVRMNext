'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { FormError, Label } from '@/components/ui/extension/field';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
    useMonthlyCollectionGroupsByCustom,
    useMonthlyCollectionRegNoName,
    useMonthlyCollectionReport
} from '@/hooks/fees/useMonthlyCollectionReport';
import { feeMonthlyCollectionReportSchema } from '@/schemas/fees/reports';
import type {
    IMonthlyCollectionCustomGroupItem,
    IMonthlyCollectionFeeGroupItem,
    IMonthlyCollectionReportHead,
    IMonthlyCollectionReportRow,
    IMonthlyCollectionStudentItem,
    IMonthlyCollectionTermItem
} from '@/types/fees/reports/monthly_collection_report';
import { zodResolver } from '@hookform/resolvers/zod';
import { FileSpreadsheet, FileText, Loader2, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Controller, type SubmitHandler, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

type FormFields = z.infer<typeof feeMonthlyCollectionReportSchema>;

interface MonthlyCollectionFormProps {
    groupOrTerm: 'T' | 'G';
    initialStudents: IMonthlyCollectionStudentItem[];
    initialCustomGroups: IMonthlyCollectionCustomGroupItem[];
    initialFeeGroups: IMonthlyCollectionFeeGroupItem[];
    initialTerms: IMonthlyCollectionTermItem[];
    isLoadingDetails: boolean;
    onReportGenerated: (
        rows: IMonthlyCollectionReportRow[],
        heads: IMonthlyCollectionReportHead[],
        dateRange: { fromDate: string; toDate: string }
    ) => void;
    onReportLoadingChange: (loading: boolean) => void;
    onReset: () => void;
}

const getTodayIso = () => new Date().toISOString().split('T')[0];

function getCustomGroupName(item: IMonthlyCollectionCustomGroupItem): string {
    return String(item.fmg_groupname ?? item.fmgG_GroupName ?? '').trim();
}

function formatStudentLabel(student: IMonthlyCollectionStudentItem): string {
    const fullName = [student.amsT_FirstName, student.amsT_MiddleName, student.amsT_LastName]
        .filter((part) => typeof part === 'string' && part.trim() !== '')
        .join(' ')
        .trim();

    const baseName = fullName || String(student.studentName ?? student.amsT_StudentName ?? '').trim();
    const admNo = String(student.amsT_AdmNo ?? student.amsT_RegistrationNo ?? '').trim();

    if (baseName && admNo && !baseName.toLowerCase().includes(admNo.toLowerCase())) {
        return `${baseName} (${admNo})`;
    }
    return baseName || admNo || String(student.amsT_Id);
}

export function MonthlyCollectionForm({
    groupOrTerm,
    initialStudents,
    initialCustomGroups,
    initialFeeGroups,
    initialTerms,
    isLoadingDetails,
    onReportGenerated,
    onReportLoadingChange,
    onReset
}: MonthlyCollectionFormProps) {
    const [students, setStudents] = useState<IMonthlyCollectionStudentItem[]>(initialStudents);
    const [customGroups, setCustomGroups] = useState<IMonthlyCollectionCustomGroupItem[]>(initialCustomGroups);
    const [feeGroups, setFeeGroups] = useState<IMonthlyCollectionFeeGroupItem[]>(initialFeeGroups);
    const [terms, setTerms] = useState<IMonthlyCollectionTermItem[]>(initialTerms);
    const [groupCheck, setGroupCheck] = useState(false);

    const { mutateAsync: fetchStudentsByMode, isPending: isLoadingStudents } = useMonthlyCollectionRegNoName();
    const { mutateAsync: fetchGroupsByCustom, isPending: isLoadingGroups } = useMonthlyCollectionGroupsByCustom();
    const { mutateAsync: generateReport, isPending: isGeneratingReport } = useMonthlyCollectionReport();

    const today = getTodayIso();

    const {
        control,
        handleSubmit,
        register,
        setValue,
        setError,
        clearErrors,
        watch,
        reset,
        formState: { errors, isSubmitting }
    } = useForm<FormFields>({
        resolver: zodResolver(feeMonthlyCollectionReportSchema),
        defaultValues: {
            allindi: 'all',
            admnoname: 'admno',
            amsT_Id: '',
            customGroupIds: [],
            feeGroupIds: [],
            termIds: [],
            chequedate: false,
            status: 'act',
            fromDate: today,
            toDate: today
        }
    });

    const allindi = watch('allindi');
    const admnoname = watch('admnoname');
    const fromDateValue = watch('fromDate');
    const selectedCustomGroupIds = watch('customGroupIds') ?? [];
    const selectedFeeGroupIds = watch('feeGroupIds') ?? [];
    const selectedTermIds = watch('termIds') ?? [];

    useEffect(() => {
        setStudents(initialStudents);
    }, [initialStudents]);

    useEffect(() => {
        setCustomGroups(initialCustomGroups);
        setValue(
            'customGroupIds',
            initialCustomGroups.map((c) => c.fmgG_Id),
            { shouldValidate: false }
        );
    }, [initialCustomGroups, setValue]);

    useEffect(() => {
        setFeeGroups(initialFeeGroups);
        setValue(
            'feeGroupIds',
            initialFeeGroups.map((g) => g.fmG_Id),
            { shouldValidate: false }
        );
    }, [initialFeeGroups, setValue]);

    useEffect(() => {
        setTerms(initialTerms);
        setValue('termIds', [], { shouldValidate: false });
    }, [initialTerms, setValue]);

    const handleViewModeChange = (mode: 'all' | 'indi') => {
        setValue('allindi', mode, { shouldValidate: false });
        if (mode === 'all') {
            setValue('amsT_Id', '', { shouldValidate: false });
            clearErrors('amsT_Id');
        }
    };

    const handleRegNoNameChange = async (mode: 'admno' | 'name') => {
        setValue('admnoname', mode);
        setValue('amsT_Id', '', { shouldValidate: false });
        clearErrors('amsT_Id');

        try {
            const res = await fetchStudentsByMode({ regornamedetails: mode });
            const list = res?.data?.studentlist ?? (res as any)?.studentlist ?? (Array.isArray(res?.data) ? res.data : []);
            setStudents(Array.isArray(list) ? list : []);
        } catch (error: any) {
            toast.error(error?.message || 'Failed to load student list');
        }
    };

    const syncFeeGroupsForCustomSelection = async (nextCustomIds: number[]) => {
        if (nextCustomIds.length === 0) {
            setFeeGroups([]);
            setValue('feeGroupIds', [], { shouldValidate: true });
            return;
        }

        try {
            const res = await fetchGroupsByCustom({
                reporttype: groupOrTerm,
                FMGG_Ids: nextCustomIds
            });
            const list = (res as any)?.data?.grouplist ?? (Array.isArray(res?.data) ? res.data : []);
            if (Array.isArray(list)) {
                setFeeGroups(list);
                setValue(
                    'feeGroupIds',
                    list.map((g: IMonthlyCollectionFeeGroupItem) => g.fmG_Id),
                    { shouldValidate: true }
                );
            }
        } catch {
            // Keep existing feeGroups list if cascade endpoint is unavailable
        }
    };

    const handleCustomGroupToggle = (id: number, checked: boolean) => {
        const nextIds = checked
            ? Array.from(new Set([...selectedCustomGroupIds, id]))
            : selectedCustomGroupIds.filter((item) => item !== id);

        setValue('customGroupIds', nextIds, { shouldValidate: true, shouldDirty: true });
        syncFeeGroupsForCustomSelection(nextIds);
    };

    const handleCustomGroupSelectAll = (checked: boolean) => {
        const nextIds = checked ? customGroups.map((c) => c.fmgG_Id) : [];
        setValue('customGroupIds', nextIds, { shouldValidate: true, shouldDirty: true });
        syncFeeGroupsForCustomSelection(nextIds);
    };

    const handleFeeGroupToggle = (id: number, checked: boolean) => {
        const nextIds = checked ? Array.from(new Set([...selectedFeeGroupIds, id])) : selectedFeeGroupIds.filter((item) => item !== id);

        setValue('feeGroupIds', nextIds, { shouldValidate: true, shouldDirty: true });
    };

    const handleFeeGroupSelectAll = (checked: boolean) => {
        const nextIds = checked ? feeGroups.map((g) => g.fmG_Id) : [];
        setValue('feeGroupIds', nextIds, { shouldValidate: true, shouldDirty: true });
    };

    const handleTermToggle = (id: number, checked: boolean) => {
        const nextIds = checked ? Array.from(new Set([...selectedTermIds, id])) : selectedTermIds.filter((item) => item !== id);

        setValue('termIds', nextIds, { shouldValidate: true, shouldDirty: true });
        if (nextIds.length > 0) clearErrors('termIds');
    };

    const handleTermSelectAll = (checked: boolean) => {
        const nextIds = checked ? terms.map((t) => t.fmT_Id) : [];
        setValue('termIds', nextIds, { shouldValidate: true, shouldDirty: true });
        if (nextIds.length > 0) clearErrors('termIds');
    };

    const handleResetForm = () => {
        const currentToday = getTodayIso();
        setStudents(initialStudents);
        setCustomGroups(initialCustomGroups);
        setFeeGroups(initialFeeGroups);
        setTerms(initialTerms);
        setGroupCheck(false);

        reset({
            allindi: 'all',
            admnoname: 'admno',
            amsT_Id: '',
            customGroupIds: initialCustomGroups.map((c) => c.fmgG_Id),
            feeGroupIds: initialFeeGroups.map((g) => g.fmG_Id),
            termIds: [],
            chequedate: false,
            status: 'act',
            fromDate: currentToday,
            toDate: currentToday
        });
        onReset();
    };

    const onSubmit: SubmitHandler<FormFields> = async (data) => {
        if (groupOrTerm === 'T' && (!data.termIds || data.termIds.length === 0)) {
            setError('termIds', { type: 'manual', message: 'Select at least one Term' });
            return;
        }

        onReportLoadingChange(true);
        try {
            const payload = {
                Fromdate: data.fromDate,
                Todate: data.toDate,
                allorindivflag: data.allindi,
                idamstid: data.allindi === 'all' ? '' : (data.amsT_Id ?? ''),
                flagleft: 0,
                customflag: '0',
                groupflag: groupCheck ? '1' : '0',
                studenttype: data.status,
                FMG_Ids: data.feeGroupIds,
                FMT_Ids: groupOrTerm === 'T' ? data.termIds : [],
                term_group: groupOrTerm,
                chequedate: data.chequedate ? 1 : 0
            };

            const res = await generateReport(payload);
            const rawData = res?.data ?? (res as any);
            const reportRows: IMonthlyCollectionReportRow[] = Array.isArray(rawData?.alldatagridreport) ? rawData.alldatagridreport : [];
            const reportHeads: IMonthlyCollectionReportHead[] = Array.isArray(rawData?.alldatagridreportheads)
                ? rawData.alldatagridreportheads
                : [];

            if (reportRows.length > 0) {
                onReportGenerated(reportRows, reportHeads, {
                    fromDate: data.fromDate,
                    toDate: data.toDate
                });
                toast.success(res?.message || 'Report generated successfully');
            } else {
                onReportGenerated([], [], { fromDate: data.fromDate, toDate: data.toDate });
                toast.info('Record Not Found !!');
            }
        } catch (error: any) {
            onReportGenerated([], [], { fromDate: data.fromDate, toDate: data.toDate });
            toast.error(error?.message || 'Failed to generate report');
        } finally {
            onReportLoadingChange(false);
        }
    };

    const allCustomSelected = customGroups.length > 0 && selectedCustomGroupIds.length === customGroups.length;
    const someCustomSelected = selectedCustomGroupIds.length > 0 && selectedCustomGroupIds.length < customGroups.length;

    const allFeeGroupsSelected = feeGroups.length > 0 && selectedFeeGroupIds.length === feeGroups.length;
    const someFeeGroupsSelected = selectedFeeGroupIds.length > 0 && selectedFeeGroupIds.length < feeGroups.length;

    const allTermsSelected = terms.length > 0 && selectedTermIds.length === terms.length;
    const someTermsSelected = selectedTermIds.length > 0 && selectedTermIds.length < terms.length;

    const busy = isSubmitting || isGeneratingReport;

    return (
        <CollapsibleSection
            title='Fee Monthly Collection Extract Register'
            description='Select filters and date range to generate the monthly collection extract register'
            defaultOpen={true}
            icon={<FileSpreadsheet className='h-5 w-5 text-primary' />}>
            <form onSubmit={handleSubmit(onSubmit)} className='space-y-6 pt-2'>
                {/* Row 1: All/Individual + AdmNo/Name + Student Dropdown */}
                <div className='grid grid-cols-1 items-start gap-6 md:grid-cols-3'>
                    <Card className='border bg-muted/20 p-4 shadow-sm'>
                        <div className='flex items-center justify-center gap-8'>
                            {(
                                [
                                    { label: 'All', value: 'all' },
                                    { label: 'Individual', value: 'indi' }
                                ] as const
                            ).map((mode) => (
                                <label key={mode.value} className='flex cursor-pointer items-center gap-2.5'>
                                    <input
                                        type='radio'
                                        value={mode.value}
                                        checked={allindi === mode.value}
                                        onChange={() => handleViewModeChange(mode.value)}
                                        className='h-4 w-4 text-primary accent-primary'
                                    />
                                    <span className='font-medium text-sm'>{mode.label}</span>
                                </label>
                            ))}
                        </div>
                    </Card>

                    {allindi === 'indi' && (
                        <>
                            <Card className='border bg-muted/20 p-4 shadow-sm'>
                                <div className='flex items-center justify-center gap-8'>
                                    {(
                                        [
                                            { label: 'Adm No', value: 'admno' },
                                            { label: 'Name', value: 'name' }
                                        ] as const
                                    ).map((mode) => (
                                        <label key={mode.value} className='flex cursor-pointer items-center gap-2.5'>
                                            <input
                                                type='radio'
                                                value={mode.value}
                                                checked={admnoname === mode.value}
                                                onChange={() => {
                                                    handleRegNoNameChange(mode.value);
                                                }}
                                                className='h-4 w-4 text-primary accent-primary'
                                            />
                                            <span className='font-medium text-sm'>{mode.label}</span>
                                        </label>
                                    ))}
                                </div>
                            </Card>

                            <div className='space-y-2'>
                                <Label isRequired className='font-medium'>
                                    Student Name
                                </Label>
                                <Controller
                                    name='amsT_Id'
                                    control={control}
                                    render={({ field }) => (
                                        <Select
                                            value={field.value || ''}
                                            onValueChange={(val) => {
                                                field.onChange(val);
                                                clearErrors('amsT_Id');
                                            }}
                                            disabled={isLoadingStudents || isLoadingDetails}>
                                            <SelectTrigger className='w-full'>
                                                <SelectValue placeholder={isLoadingStudents ? 'Loading students...' : 'Select Student'} />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {students.length === 0 ? (
                                                    <SelectItem value='__empty__' disabled>
                                                        No students found
                                                    </SelectItem>
                                                ) : (
                                                    students.map((student) => (
                                                        <SelectItem key={student.amsT_Id} value={String(student.amsT_Id)}>
                                                            {formatStudentLabel(student)}
                                                        </SelectItem>
                                                    ))
                                                )}
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                                {errors.amsT_Id && <FormError>{errors.amsT_Id.message}</FormError>}
                            </div>
                        </>
                    )}
                </div>

                {/* Row 2: Custom Group, Fee Group, and conditional Term Name */}
                <div className={`grid grid-cols-1 gap-6 ${groupOrTerm === 'T' ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
                    {/* Custom Group */}
                    <div className='space-y-2'>
                        <Label isRequired className='font-semibold text-sm'>
                            Custom Group
                        </Label>
                        <Card className='border bg-muted/20 p-3'>
                            <div className='max-h-52 space-y-2 overflow-y-auto pr-1'>
                                <label
                                    htmlFor='monthly-custom-group-all'
                                    className='flex cursor-pointer items-center gap-2.5 rounded border-b bg-background px-2 py-1.5 font-medium text-sm hover:bg-muted/40'>
                                    <Checkbox
                                        id='monthly-custom-group-all'
                                        checked={allCustomSelected ? true : someCustomSelected ? 'indeterminate' : false}
                                        onCheckedChange={(checked) => handleCustomGroupSelectAll(checked === true)}
                                    />
                                    <span>Select All</span>
                                </label>

                                {isLoadingDetails ? (
                                    <div className='py-4 text-center text-muted-foreground text-sm'>Loading...</div>
                                ) : customGroups.length === 0 ? (
                                    <div className='py-4 text-center text-muted-foreground text-sm'>No custom groups</div>
                                ) : (
                                    customGroups.map((role) => (
                                        <label
                                            key={role.fmgG_Id}
                                            htmlFor={`monthly-custom-group-${role.fmgG_Id}`}
                                            className='flex cursor-pointer items-center gap-2.5 rounded px-2 py-1 text-sm hover:bg-muted/40'>
                                            <Checkbox
                                                id={`monthly-custom-group-${role.fmgG_Id}`}
                                                checked={selectedCustomGroupIds.includes(role.fmgG_Id)}
                                                onCheckedChange={(checked) => handleCustomGroupToggle(role.fmgG_Id, checked === true)}
                                            />
                                            <span>{getCustomGroupName(role)}</span>
                                        </label>
                                    ))
                                )}
                            </div>
                        </Card>
                        {errors.customGroupIds && <FormError>{errors.customGroupIds.message}</FormError>}
                    </div>

                    {/* Fee Group */}
                    <div className='space-y-2'>
                        <div className='flex items-center justify-between'>
                            <Label isRequired className='font-semibold text-sm'>
                                Fee Group
                            </Label>
                            <label
                                htmlFor='monthly-fee-group-all-flag'
                                className='flex cursor-pointer items-center gap-1.5 text-muted-foreground text-xs'>
                                <Checkbox
                                    id='monthly-fee-group-all-flag'
                                    checked={groupCheck}
                                    onCheckedChange={(checked) => setGroupCheck(checked === true)}
                                />
                                <span>All Flag</span>
                            </label>
                        </div>
                        <Card className='border bg-muted/20 p-3'>
                            <div className='max-h-52 space-y-2 overflow-y-auto pr-1'>
                                <label
                                    htmlFor='monthly-fee-group-all'
                                    className='flex cursor-pointer items-center gap-2.5 rounded border-b bg-background px-2 py-1.5 font-medium text-sm hover:bg-muted/40'>
                                    <Checkbox
                                        id='monthly-fee-group-all'
                                        checked={allFeeGroupsSelected ? true : someFeeGroupsSelected ? 'indeterminate' : false}
                                        onCheckedChange={(checked) => handleFeeGroupSelectAll(checked === true)}
                                    />
                                    <span>Select All</span>
                                </label>

                                {isLoadingDetails || isLoadingGroups ? (
                                    <div className='py-4 text-center text-muted-foreground text-sm'>Loading...</div>
                                ) : feeGroups.length === 0 ? (
                                    <div className='py-4 text-center text-muted-foreground text-sm'>No fee groups</div>
                                ) : (
                                    feeGroups.map((role) => (
                                        <label
                                            key={role.fmG_Id}
                                            htmlFor={`monthly-fee-group-${role.fmG_Id}`}
                                            className='flex cursor-pointer items-center gap-2.5 rounded px-2 py-1 text-sm hover:bg-muted/40'>
                                            <Checkbox
                                                id={`monthly-fee-group-${role.fmG_Id}`}
                                                checked={selectedFeeGroupIds.includes(role.fmG_Id)}
                                                onCheckedChange={(checked) => handleFeeGroupToggle(role.fmG_Id, checked === true)}
                                            />
                                            <span>{role.fmG_GroupName}</span>
                                        </label>
                                    ))
                                )}
                            </div>
                        </Card>
                        {errors.feeGroupIds && <FormError>{errors.feeGroupIds.message}</FormError>}
                    </div>

                    {/* Term Name (only when groupOrTerm === 'T') */}
                    {groupOrTerm === 'T' && (
                        <div className='space-y-2'>
                            <Label isRequired className='font-semibold text-sm'>
                                Term Name
                            </Label>
                            <Card className='border bg-muted/20 p-3'>
                                <div className='max-h-52 space-y-2 overflow-y-auto pr-1'>
                                    <label
                                        htmlFor='monthly-term-all'
                                        className='flex cursor-pointer items-center gap-2.5 rounded border-b bg-background px-2 py-1.5 font-medium text-sm hover:bg-muted/40'>
                                        <Checkbox
                                            id='monthly-term-all'
                                            checked={allTermsSelected ? true : someTermsSelected ? 'indeterminate' : false}
                                            onCheckedChange={(checked) => handleTermSelectAll(checked === true)}
                                        />
                                        <span>ALL</span>
                                    </label>

                                    {isLoadingDetails ? (
                                        <div className='py-4 text-center text-muted-foreground text-sm'>Loading...</div>
                                    ) : terms.length === 0 ? (
                                        <div className='py-4 text-center text-muted-foreground text-sm'>No terms</div>
                                    ) : (
                                        terms.map((role) => (
                                            <label
                                                key={role.fmT_Id}
                                                htmlFor={`monthly-term-${role.fmT_Id}`}
                                                className='flex cursor-pointer items-center gap-2.5 rounded px-2 py-1 text-sm hover:bg-muted/40'>
                                                <Checkbox
                                                    id={`monthly-term-${role.fmT_Id}`}
                                                    checked={selectedTermIds.includes(role.fmT_Id)}
                                                    onCheckedChange={(checked) => handleTermToggle(role.fmT_Id, checked === true)}
                                                />
                                                <span>{role.fmT_Name}</span>
                                            </label>
                                        ))
                                    )}
                                </div>
                            </Card>
                            {errors.termIds && <FormError>{errors.termIds.message}</FormError>}
                        </div>
                    )}
                </div>

                {/* Row 3: Cheque Date + Active/Left + From Date + To Date */}
                <div className='grid grid-cols-1 items-center gap-6 border-t pt-6 md:grid-cols-12'>
                    <div className='md:col-span-2'>
                        <Controller
                            name='chequedate'
                            control={control}
                            render={({ field }) => (
                                <label htmlFor='monthly-cheque-date' className='flex cursor-pointer items-center gap-2.5'>
                                    <Checkbox
                                        id='monthly-cheque-date'
                                        checked={field.value}
                                        onCheckedChange={(checked) => field.onChange(checked === true)}
                                    />
                                    <span className='font-medium text-sm'>Cheque Date</span>
                                </label>
                            )}
                        />
                    </div>

                    <div className='md:col-span-3'>
                        <Card className='border bg-muted/20 p-3 shadow-sm'>
                            <Controller
                                name='status'
                                control={control}
                                render={({ field }) => (
                                    <div className='flex items-center justify-center gap-8'>
                                        {(
                                            [
                                                { label: 'Active', value: 'act' },
                                                { label: 'Left', value: 'lft' }
                                            ] as const
                                        ).map((opt) => (
                                            <label key={opt.value} className='flex cursor-pointer items-center gap-2'>
                                                <input
                                                    type='radio'
                                                    value={opt.value}
                                                    checked={field.value === opt.value}
                                                    onChange={() => field.onChange(opt.value)}
                                                    className='h-4 w-4 text-primary accent-primary'
                                                />
                                                <span className='font-medium text-sm'>{opt.label}</span>
                                            </label>
                                        ))}
                                    </div>
                                )}
                            />
                        </Card>
                    </div>

                    <div className='space-y-1.5 md:col-span-3'>
                        <div className='flex items-center gap-3'>
                            <Label isRequired className='w-24 shrink-0 font-medium'>
                                From Date
                            </Label>
                            <input
                                type='date'
                                className='flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring'
                                onKeyDown={(e) => e.preventDefault()}
                                {...register('fromDate', {
                                    onChange: (e) => {
                                        const nextFrom = e.target.value;
                                        const currentTo = watch('toDate');
                                        if (currentTo && nextFrom > currentTo) {
                                            setValue('toDate', nextFrom, { shouldValidate: true });
                                        }
                                    }
                                })}
                            />
                        </div>
                        {errors.fromDate && <FormError className='pl-27'>{errors.fromDate.message}</FormError>}
                    </div>

                    <div className='space-y-1.5 md:col-span-4'>
                        <div className='flex items-center gap-3'>
                            <Label isRequired className='w-24 shrink-0 font-medium'>
                                To Date
                            </Label>
                            <input
                                type='date'
                                className='flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring'
                                onKeyDown={(e) => e.preventDefault()}
                                min={fromDateValue || ''}
                                disabled={!fromDateValue}
                                {...register('toDate')}
                            />
                        </div>
                        {errors.toDate && <FormError className='pl-27'>{errors.toDate.message}</FormError>}
                    </div>
                </div>

                {/* Action Buttons */}
                <div className='flex flex-wrap items-center justify-center gap-4 border-t pt-6'>
                    <Button type='submit' disabled={busy || isLoadingDetails} className='min-w-32'>
                        {busy ? (
                            <>
                                <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                                Generating...
                            </>
                        ) : (
                            <>
                                <FileText className='mr-2 h-4 w-4' />
                                Report
                            </>
                        )}
                    </Button>
                    <Button type='button' variant='outline' onClick={handleResetForm} disabled={busy}>
                        <RotateCcw className='mr-2 h-4 w-4' />
                        Cancel
                    </Button>
                </div>
            </form>
        </CollapsibleSection>
    );
}
