'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormError } from '@/components/ui/extension/field';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { feeReceiptLogo, useFeeStudentTermWisePaidReportAcademic, useFeeStudentTermWisePaidReportClassdrop } from '@/hooks/fees/useReports';
import { getFeesSectionListByClassId } from '@/server/fees/reports/fee_DefaulterReport';
import { getFeeHeadWiseReport } from '@/server/fees/reports/headwiseReport';
import type { IFeeSectionDropdownList, IFeeStudentHeadWiseReport } from '@/types/fees/reports/reports';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { Controller, type SubmitHandler, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { type GroupedStudentHeadWise, exportHeadWiseToExcel, printHeadWiseReport } from './_components/export_and_excel';

const feeStudentHeadReportSchema = z.object({
    academicYearId: z
        .number({ required_error: 'Academic Year is required', invalid_type_error: 'Academic Year is required' })
        .min(1, 'Academic Year is required'),
    classId: z.number({ required_error: 'Class is required', invalid_type_error: 'Class is required' }).min(0, 'Class is required'),
    sectionId: z.number({ required_error: 'Section is required', invalid_type_error: 'Section is required' }).min(0, 'Section is required')
});

type FormFields = z.infer<typeof feeStudentHeadReportSchema>;

export default function FeeStudentHeadWiseReport() {
    const {
        handleSubmit,
        control,
        watch,
        setValue,
        reset,
        formState: { errors }
    } = useForm<FormFields>({
        resolver: zodResolver(feeStudentHeadReportSchema),
        defaultValues: {
            academicYearId: undefined,
            classId: undefined,
            sectionId: undefined
        }
    });

    const { data: academicYearData, isLoading: loadingYears } = useFeeStudentTermWisePaidReportAcademic();
    const { data: classListResponse, isLoading: loadingClasses } = useFeeStudentTermWisePaidReportClassdrop();
    const { data: logoResponse } = feeReceiptLogo();

    const [sections, setSections] = useState<IFeeSectionDropdownList[]>([]);
    const [loadingSections, setLoadingSections] = useState(false);
    const [reportData, setReportData] = useState<IFeeStudentHeadWiseReport[]>([]);
    const [reportLoading, setReportLoading] = useState(false);
    const [formKey, setFormKey] = useState(0);

    const academicYearId = watch('academicYearId');
    const classId = watch('classId');

    const logoUrl = useMemo(() => {
        const payload = (logoResponse as any)?.data !== undefined ? (logoResponse as any).data : logoResponse;
        const list = Array.isArray(payload)
            ? payload
            : payload?.institutionlist || payload?.logoList || payload?.data || (payload ? [payload] : []);
        const item = Array.isArray(list) ? list[0] : null;
        return item?.asC_Logo_Path || item?.ASC_Logo_Path || item?.logoPath || '';
    }, [logoResponse]);

    const { groupedStudents, grandTotals } = useMemo(() => {
        const studentMap = new Map<number, GroupedStudentHeadWise>();

        for (const row of reportData) {
            const key = row.amsT_Id;
            let entry = studentMap.get(key);
            if (!entry) {
                entry = {
                    amsT_Id: row.amsT_Id,
                    studentName: row.studentName,
                    amsT_AdmNo: row.amsT_AdmNo,
                    asmcL_ClassName: row.asmcL_ClassName,
                    asmC_SectionName: row.asmC_SectionName,
                    headdetails: [],
                    tot_charges: 0,
                    total_paid: 0,
                    total_balance: 0
                };
                studentMap.set(key, entry);
            }

            const charges = Number(row.totalCharges || 0);
            const paid = Number(row.paid || 0);
            const balance = Number(row.totalTobePaid || 0);

            entry.headdetails.push({
                fmH_FeeName: row.fmH_FeeName,
                totalCharges: charges,
                paid,
                totalTobePaid: balance
            });
            entry.tot_charges += charges;
            entry.total_paid += paid;
            entry.total_balance += balance;
        }

        const students = Array.from(studentMap.values());
        const totals = students.reduce(
            (acc, s) => ({
                totalCharges: acc.totalCharges + s.tot_charges,
                totalPaid: acc.totalPaid + s.total_paid,
                totalBalance: acc.totalBalance + s.total_balance
            }),
            { totalCharges: 0, totalPaid: 0, totalBalance: 0 }
        );

        return { groupedStudents: students, grandTotals: totals };
    }, [reportData]);

    const fetchSections = async (asmayId: number, asmclId: number) => {
        setLoadingSections(true);
        try {
            const res = await getFeesSectionListByClassId(asmayId, asmclId);
            const list = Array.isArray(res?.data) ? res.data : [];
            setSections(list);
            if (list.length === 0) {
                toast.info('No Section Found Kindly select Another Class/Year');
            }
        } catch {
            setSections([]);
            toast.error('Failed to load sections');
        } finally {
            setLoadingSections(false);
        }
    };

    const handleAcademicYearChange = (value: number) => {
        setValue('academicYearId', value, { shouldValidate: true });
        setValue('sectionId', undefined as unknown as number);
        if (classId !== undefined) {
            fetchSections(value, classId);
        } else {
            setSections([]);
        }
    };

    const handleClassChange = (value: number) => {
        setValue('classId', value, { shouldValidate: true });
        setValue('sectionId', undefined as unknown as number);
        if (academicYearId !== undefined && academicYearId > 0) {
            fetchSections(academicYearId, value);
        } else {
            setSections([]);
            toast.info('Please select Academic Year first');
        }
    };

    const handleReset = () => {
        reset({
            academicYearId: undefined,
            classId: undefined,
            sectionId: undefined
        });
        setSections([]);
        setReportData([]);
        setFormKey((k) => k + 1);
    };

    const handleExportExcel = () => {
        if (groupedStudents.length === 0) {
            toast.error('No data to export!');
            return;
        }

        try {
            exportHeadWiseToExcel(groupedStudents, grandTotals, 'Fee_Student_Headwise_Report');
            toast.success('Excel file downloaded successfully!');
        } catch (error) {
            console.error('Error generating Excel:', error);
            toast.error('Failed to generate Excel file');
        }
    };

    const handlePrint = () => {
        if (groupedStudents.length === 0) {
            toast.error('No data to print!');
            return;
        }
        printHeadWiseReport(groupedStudents, grandTotals, logoUrl);
    };

    const onSubmit: SubmitHandler<FormFields> = async (data) => {
        setReportData([]);
        setReportLoading(true);
        try {
            const payload = {
                ASMAY_Id: data.academicYearId,
                fillclasflg: data.classId,
                fillseccls: data.sectionId
            };

            const response = await getFeeHeadWiseReport(payload);

            if (response?.success === false) {
                toast.error(response?.message || 'Failed to generate report');
                return;
            }

            const payloadData = response?.data && !Array.isArray(response.data) ? response.data : null;
            const apiList: any[] = Array.isArray(response?.data)
                ? response.data
                : Array.isArray(payloadData?.getreportdata)
                  ? payloadData.getreportdata
                  : Array.isArray(payloadData?.getReportData)
                    ? payloadData.getReportData
                    : Array.isArray(payloadData?.data)
                      ? payloadData.data
                      : [];

            if (apiList.length === 0) {
                toast.info(response?.message || 'No Record Found');
                return;
            }

            const mapped: IFeeStudentHeadWiseReport[] = apiList.map((item, index) => ({
                id: index + 1,
                fmH_Id: Number(item.fmH_Id ?? item.FMH_Id ?? 0),
                asmcL_Id: Number(item.asmcL_Id ?? item.ASMCL_Id ?? 0),
                asmcL_ClassName: String(item.asmcL_ClassName ?? item.ASMCL_ClassName ?? ''),
                asmcL_Order: Number(item.asmcL_Order ?? item.ASMCL_Order ?? 0),
                asmC_Order: Number(item.asmC_Order ?? item.ASMC_Order ?? 0),
                asmS_Id: Number(item.asmS_Id ?? item.ASMS_Id ?? 0),
                asmC_SectionName: String(item.asmC_SectionName ?? item.ASMC_SectionName ?? ''),
                amsT_Id: Number(item.amsT_Id ?? item.AMST_Id ?? 0),
                studentName: String(item.studentName ?? item.StudentName ?? '').trim(),
                amsT_AdmNo: String(item.amsT_AdmNo ?? item.AMST_AdmNo ?? ''),
                fmH_FeeName: String(item.fmH_FeeName ?? item.FMH_FeeName ?? ''),
                totalCharges: Number(item.totalCharges ?? item.TotalCharges ?? 0),
                concession: Number(item.concession ?? item.Concession ?? 0),
                totalTobePaid: Number(item.totalTobePaid ?? item.TotalTobePaid ?? 0),
                paid: Number(item.paid ?? item.Paid ?? 0)
            }));

            setReportData(mapped);
            toast.success('Report generated successfully');
        } catch (error: any) {
            console.error(error);
            toast.error(error?.message || 'Failed to generate report');
        } finally {
            setReportLoading(false);
        }
    };

    return (
        <div className='min-h-screen bg-gray-50 py-8'>
            <form onSubmit={handleSubmit(onSubmit)} className='space-y-8'>
                <div className='mx-auto max-w-7xl'>
                    <Card className='border-0 shadow-xl'>
                        <div className='p-8'>
                            <div className='space-y-8'>
                                <div key={formKey} className='grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3'>
                                    {/* Academic Year */}
                                    <div className='space-y-3'>
                                        <Label className='font-semibold text-lg'>
                                            Academic Year <span className='text-red-500'>*</span>
                                        </Label>
                                        <Controller
                                            name='academicYearId'
                                            control={control}
                                            render={({ field }) => (
                                                <Select
                                                    value={field.value !== undefined ? String(field.value) : ''}
                                                    onValueChange={(v) => handleAcademicYearChange(Number(v))}>
                                                    <SelectTrigger className='w-full text-center'>
                                                        <SelectValue placeholder='--Select Academic Year--' />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {loadingYears ? (
                                                            <SelectItem value='loading' disabled>
                                                                Loading...
                                                            </SelectItem>
                                                        ) : (
                                                            academicYearData?.data?.map((item: any) => (
                                                                <SelectItem key={item.asmaY_Id} value={String(item.asmaY_Id)}>
                                                                    {item.asmaY_Year}
                                                                </SelectItem>
                                                            ))
                                                        )}
                                                    </SelectContent>
                                                </Select>
                                            )}
                                        />
                                        {errors.academicYearId && <FormError className='mt-1'>{errors.academicYearId.message}</FormError>}
                                    </div>

                                    {/* Class */}
                                    <div className='space-y-3'>
                                        <Label className='font-semibold text-lg'>
                                            Class <span className='text-red-500'>*</span>
                                        </Label>
                                        <Controller
                                            name='classId'
                                            control={control}
                                            render={({ field }) => (
                                                <Select
                                                    value={field.value !== undefined ? String(field.value) : ''}
                                                    onValueChange={(v) => handleClassChange(Number(v))}>
                                                    <SelectTrigger className='w-full text-center'>
                                                        <SelectValue placeholder='--Select Class--' />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {loadingClasses ? (
                                                            <SelectItem value='loading' disabled>
                                                                Loading...
                                                            </SelectItem>
                                                        ) : (
                                                            <>
                                                                <SelectItem value='0'>All</SelectItem>
                                                                {classListResponse?.data?.map((item) => (
                                                                    <SelectItem key={item.asmcL_Id} value={String(item.asmcL_Id)}>
                                                                        {item.asmcL_ClassName}
                                                                    </SelectItem>
                                                                ))}
                                                            </>
                                                        )}
                                                    </SelectContent>
                                                </Select>
                                            )}
                                        />
                                        {errors.classId && <FormError className='mt-1'>{errors.classId.message}</FormError>}
                                    </div>

                                    {/* Section */}
                                    <div className='space-y-3'>
                                        <Label className='font-semibold text-lg'>
                                            Section <span className='text-red-500'>*</span>
                                        </Label>
                                        <Controller
                                            name='sectionId'
                                            control={control}
                                            render={({ field }) => (
                                                <Select
                                                    value={field.value !== undefined ? String(field.value) : ''}
                                                    onValueChange={(v) => field.onChange(Number(v))}
                                                    disabled={loadingSections || classId === undefined}>
                                                    <SelectTrigger className='w-full text-center'>
                                                        <SelectValue
                                                            placeholder={loadingSections ? 'Loading sections...' : '--Select Section--'}
                                                        />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {loadingSections ? (
                                                            <SelectItem value='loading' disabled>
                                                                Loading...
                                                            </SelectItem>
                                                        ) : (
                                                            <>
                                                                <SelectItem value='0'>All</SelectItem>
                                                                {sections.map((item) => (
                                                                    <SelectItem key={item.asmS_Id} value={String(item.asmS_Id)}>
                                                                        {item.asmC_SectionName}
                                                                    </SelectItem>
                                                                ))}
                                                            </>
                                                        )}
                                                    </SelectContent>
                                                </Select>
                                            )}
                                        />
                                        {errors.sectionId && <FormError className='mt-1'>{errors.sectionId.message}</FormError>}
                                    </div>
                                </div>

                                <div>
                                    <div className='flex justify-end gap-4 border-t pt-8'>
                                        <Button type='button' size='lg' variant='outline' className='px-8' onClick={handleReset}>
                                            Cancel
                                        </Button>
                                        <Button type='submit' disabled={reportLoading} className='min-w-32'>
                                            {reportLoading ? 'Generating...' : 'Report'}
                                        </Button>
                                    </div>

                                    {groupedStudents.length > 0 && (
                                        <div className='-mx-8 mt-12 overflow-hidden rounded-lg bg-white shadow-xl'>
                                            {reportLoading ? (
                                                <div className='p-24 text-center'>
                                                    <div className='inline-block h-14 w-14 animate-spin rounded-full border-4 border-primary border-t-transparent' />
                                                    <p className='mt-6 text-lg text-muted-foreground'>Generating report, please wait...</p>
                                                </div>
                                            ) : (
                                                <CollapsibleSection
                                                    defaultOpen={true}
                                                    variant='default'
                                                    size='lg'
                                                    className='shadow-lg transition-shadow duration-300 hover:shadow-xl'>
                                                    <div className='flex items-center justify-between border-b bg-primary/5 px-8 py-6'>
                                                        <div>
                                                            <h2 className='font-bold text-2xl text-primary'>FEE STUDENT HEADWISE REPORT</h2>
                                                        </div>
                                                        <div className='flex gap-3'>
                                                            <Button
                                                                type='button'
                                                                size='sm'
                                                                className='h-8 w-auto px-3 text-xs'
                                                                onClick={handleExportExcel}>
                                                                Export Excel
                                                            </Button>
                                                            <Button
                                                                type='button'
                                                                size='sm'
                                                                variant='outline'
                                                                className='h-8 w-auto px-3 text-xs'
                                                                onClick={handlePrint}>
                                                                Print
                                                            </Button>
                                                        </div>
                                                    </div>

                                                    {logoUrl && (
                                                        <div className='flex justify-center pt-4'>
                                                            <img src={logoUrl} alt='Institution Logo' className='max-h-24 w-auto' />
                                                        </div>
                                                    )}

                                                    <div className='overflow-x-auto p-4'>
                                                        <table className='w-full border-collapse text-sm'>
                                                            <thead className='bg-primary text-white'>
                                                                <tr>
                                                                    <th className='w-16 border px-3 py-2 text-center'>Sl No</th>
                                                                    <th className='border px-3 py-2 text-center'>Student Name</th>
                                                                    <th className='border px-3 py-2 text-center'>Adm No</th>
                                                                    <th className='border px-3 py-2 text-center'>Class</th>
                                                                    <th className='border px-3 py-2 text-center'>Section</th>
                                                                    <th className='border px-3 py-2 text-center'>Head Name</th>
                                                                    <th className='border px-3 py-2 text-center'>Charges</th>
                                                                    <th className='border px-3 py-2 text-center'>Paid</th>
                                                                    <th className='border px-3 py-2 text-center'>Balance</th>
                                                                    <th className='border px-3 py-2 text-center'>Total Charges</th>
                                                                    <th className='border px-3 py-2 text-center'>Total Paid</th>
                                                                    <th className='border px-3 py-2 text-center'>Total Balance</th>
                                                                </tr>
                                                            </thead>

                                                            <tbody>
                                                                {groupedStudents.map((student, studentIdx) =>
                                                                    student.headdetails.map((head, headIdx) => {
                                                                        const isFirstRow = headIdx === 0;
                                                                        const rowSpan = student.headdetails.length;

                                                                        return (
                                                                            <tr
                                                                                key={`${student.amsT_Id}_${headIdx}`}
                                                                                className='odd:bg-gray-50 hover:bg-gray-100'>
                                                                                {isFirstRow && (
                                                                                    <td
                                                                                        rowSpan={rowSpan}
                                                                                        className='border px-3 py-2 text-center align-middle'>
                                                                                        {studentIdx + 1}
                                                                                    </td>
                                                                                )}
                                                                                {isFirstRow && (
                                                                                    <td
                                                                                        rowSpan={rowSpan}
                                                                                        className='border px-3 py-2 text-center align-middle font-medium'>
                                                                                        {student.studentName}
                                                                                    </td>
                                                                                )}
                                                                                {isFirstRow && (
                                                                                    <td
                                                                                        rowSpan={rowSpan}
                                                                                        className='border px-3 py-2 text-center align-middle font-medium'>
                                                                                        {student.amsT_AdmNo}
                                                                                    </td>
                                                                                )}
                                                                                {isFirstRow && (
                                                                                    <td
                                                                                        rowSpan={rowSpan}
                                                                                        className='border px-3 py-2 text-center align-middle font-medium'>
                                                                                        {student.asmcL_ClassName}
                                                                                    </td>
                                                                                )}
                                                                                {isFirstRow && (
                                                                                    <td
                                                                                        rowSpan={rowSpan}
                                                                                        className='border px-3 py-2 text-center align-middle font-medium'>
                                                                                        {student.asmC_SectionName}
                                                                                    </td>
                                                                                )}
                                                                                <td className='border px-3 py-2 text-left align-middle'>
                                                                                    {head.fmH_FeeName}
                                                                                </td>
                                                                                <td className='border px-3 py-2 text-center align-middle'>
                                                                                    {head.totalCharges.toLocaleString('en-IN')}
                                                                                </td>
                                                                                <td className='border px-3 py-2 text-center align-middle'>
                                                                                    {head.paid.toLocaleString('en-IN')}
                                                                                </td>
                                                                                <td className='border px-3 py-2 text-center align-middle'>
                                                                                    {head.totalTobePaid.toLocaleString('en-IN')}
                                                                                </td>
                                                                                {isFirstRow && (
                                                                                    <td
                                                                                        rowSpan={rowSpan}
                                                                                        className='border px-3 py-2 text-center align-middle font-medium'>
                                                                                        {student.tot_charges.toLocaleString('en-IN')}
                                                                                    </td>
                                                                                )}
                                                                                {isFirstRow && (
                                                                                    <td
                                                                                        rowSpan={rowSpan}
                                                                                        className='border px-3 py-2 text-center align-middle font-medium'>
                                                                                        {student.total_paid.toLocaleString('en-IN')}
                                                                                    </td>
                                                                                )}
                                                                                {isFirstRow && (
                                                                                    <td
                                                                                        rowSpan={rowSpan}
                                                                                        className='border px-3 py-2 text-center align-middle font-medium'>
                                                                                        {student.total_balance.toLocaleString('en-IN')}
                                                                                    </td>
                                                                                )}
                                                                            </tr>
                                                                        );
                                                                    })
                                                                )}
                                                                <tr className='bg-gray-100 font-bold'>
                                                                    <td colSpan={9} className='border px-3 py-2 text-right'>
                                                                        Total
                                                                    </td>
                                                                    <td className='border px-3 py-2 text-center font-bold text-blue-700'>
                                                                        {grandTotals.totalCharges.toLocaleString('en-IN')}
                                                                    </td>
                                                                    <td className='border px-3 py-2 text-center font-bold text-blue-700'>
                                                                        {grandTotals.totalPaid.toLocaleString('en-IN')}
                                                                    </td>
                                                                    <td className='border px-3 py-2 text-center font-bold text-blue-700'>
                                                                        {grandTotals.totalBalance.toLocaleString('en-IN')}
                                                                    </td>
                                                                </tr>
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                </CollapsibleSection>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </Card>
                </div>
            </form>
        </div>
    );
}
