// app/(root)/fees/feereports/feedefaulterreport/page.tsx
'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormError } from '@/components/ui/extension/field';
import { InputText } from '@/components/ui/extension/input-text';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAcademicYearDropdown, useMasterTermsDropdowndataOnlinegroupheadmapping } from '@/hooks/fees/useMasters';
import { useFeeClassListDefaulterreport } from '@/hooks/fees/useReports';
import { cn } from '@/lib/utils';
import { feeDefaulterreportStthomas } from '@/schemas/fees/reports';
import {
    type IFeeDefaulterTemplate,
    getFeeDefaulterReportStthomas,
    getFeesSectionListByClassId
} from '@/server/fees/reports/fee_DefaulterReport';
import type { IFeeClassDropdownList, IFeeSectionDropdownList, IFeeTermDropdownList } from '@/types/fees/reports/reports';
import { zodResolver } from '@hookform/resolvers/zod/dist/zod.js';
import { CheckSquare, Square } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Input } from 'react-aria-components';
import { Controller, type SubmitHandler, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';
import DataTablePrint, { type PrintableDefaulterStudent } from './_components/datatable_print';
import { exportToExcel, getRowTermValue, printTabl } from './_components/export_and_excel';

type FormFields = z.infer<typeof feeDefaulterreportStthomas>;

interface IAcademicYear {
    asmaY_Id: string | number;
    asmaY_Year: string;
    asmaY_Order?: number;
}

export default function FeeDefaulterReportstthomas() {
    const [loading, setLoading] = useState(false);
    const [filters, setFilters] = useState({
        reportType: 'All',
        academicYearId: '',
        classId: '',
        sectionId: '',
        feeTerm: '',
        studentId: '',
        filterdata: 'NameRegNo'
    });

    const {
        control,
        setValue,
        handleSubmit,
        watch,
        formState: { errors, isSubmitting }
    } = useForm<FormFields>({
        resolver: zodResolver(feeDefaulterreportStthomas),
        defaultValues: {
            academicYearId: '',
            reportType: 'All',
            classId: '',
            sectionId: '',
            feeTerm: '',
            studentId: ''
        }
    });

    const [academicYears, setAcademicYears] = useState<IAcademicYear[]>([]);
    const [reportLoading, setReportLoading] = useState(false);
    const [showReport, setShowReport] = useState(false);
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [reportData, setReportData] = useState<FeeDefaulterRow[]>([]);

    const [classes, setClasses] = useState<IFeeClassDropdownList[]>([]);
    const [sections, setSections] = useState<IFeeSectionDropdownList[]>([]);
    const [SectionLoading, setSectionLoading] = useState(false);

    const [termSearch, setTermSearch] = useState('');
    const [selectedHeadsItems, setSelectedHeadsItems] = useState<{ fmH_Id: string }[]>([]);
    const [submittedTerms, setSubmittedTerms] = useState<IFeeTermDropdownList[]>([]);
    const [emailTemplates, setEmailTemplates] = useState<IFeeDefaulterTemplate[]>([]);
    const [selectedPrintStudent, setSelectedPrintStudent] = useState<PrintableDefaulterStudent | null>(null);
    const [showPrint, setShowPrint] = useState(false);

    type FeeDefaulterRow = {
        id: number;
        studentName: string;
        regNo: string;
        class: string;
        section: string;
        fatherName: string;
        mobileNo: string;
        address: string;
        totalAmount: number;
        raw: Record<string, any>;
    };

    // Hooks
    const { data: academicData, isLoading: loadingAcademic, error: academicError } = useAcademicYearDropdown();
    // const { data: masterTerms, isLoading: masterTermsLoading, refetchAll: refetchmasterTerms } = feeSpecialHeadDROPDOWN();
    useEffect(() => {
        if (academicError) {
            toast.error(academicError?.message || 'Failed to load academic years');
            setAcademicYears([]);
            return;
        }
        if (academicData?.data && Array.isArray(academicData.data)) {
            const formatted: IAcademicYear[] = academicData.data.map((item: any) => ({
                asmaY_Id: item.asmaY_Id ?? '',
                asmaY_Year: item.asmaY_Year ?? 'Unknown Year',
                asmaY_Order: item.asmaY_Order ?? 0
            }));
            //formatted.sort((a, b) => (b.asmaY_Order || 0) - (a.asmaY_Order || 0));
            setAcademicYears(formatted);
        }
    }, [academicData, academicError]);

    const { data: classListResponse, isLoading: loadingClasses, error: classListError } = useFeeClassListDefaulterreport();
    const { data: masterTerms, isLoading: masterTermsLoading } = useMasterTermsDropdowndataOnlinegroupheadmapping();
    useEffect(() => {
        if (classListError) {
            toast.error(classListError?.message || 'Failed to load classes');
            setClasses([]);
            return;
        }
        if (classListResponse?.data && Array.isArray(classListResponse.data)) {
            setClasses(classListResponse.data);
        }
    }, [classListResponse, classListError]);

    // useEffect(() => {
    //     if (filters.classId > 0) refetchSections();
    //     else {
    //         setSections([]);
    //         setFilters((prev) => ({ ...prev, sectionId: 0 }));
    //     }
    // }, [filters.classId, refetchSections]);

    const classId = watch('classId') ?? '';
    const academicYearId = watch('academicYearId') ?? '';

    useEffect(() => {
        const fetchSections = async () => {
            const academicYearIdNum = Number(academicYearId);
            if (!academicYearId || academicYearId === 'all' || Number.isNaN(academicYearIdNum) || academicYearIdNum <= 0) {
                setSections([]);
                return;
            }

            if (!classId) {
                setSections([]);
                return;
            }

            const isAllClasses = classId === 'all';
            const classIdNum = isAllClasses ? 0 : Number(classId);

            if (!isAllClasses && (Number.isNaN(classIdNum) || classIdNum <= 0)) {
                setSections([]);
                return;
            }

            setSectionLoading(true);

            try {
                // Send asmcl_Id as 0 when "All" classes is selected so backend fetches sections by asmay_Id only
                const result = await getFeesSectionListByClassId(academicYearIdNum, classIdNum);

                console.log('sectionsdata', result);

                const data = Array.isArray(result?.data) ? result.data : [];
                setSections(data);

                if (data.length === 0) {
                    toast.info('No sections found for this class');
                }
            } catch (error: any) {
                toast.error(error.message || 'Failed to load sections');
                setSections([]);
            } finally {
                setSectionLoading(false);
            }
        };

        fetchSections();
    }, [academicYearId, classId]);

    const fmH_Ids = watch('terms') || [];
    const toggleHead = (id: string) => {
        let updated = [];

        if (fmH_Ids.includes(id)) {
            updated = fmH_Ids.filter((v: string) => v !== id);
        } else {
            updated = [...fmH_Ids, id];
        }

        // MUST be tuple: at least 1 element
        if (updated.length === 0) {
            setValue('terms', undefined as any);
        } else {
            setValue('terms', updated as [string, ...string[]], {
                shouldValidate: true
            });
        }

        setSelectedHeadsItems(updated.map((x) => ({ fmH_Id: x })));
    };

    const filteredTerms = (masterTerms?.data ?? []).filter((term) =>
        (term.fmT_Name || '').toLowerCase().includes(termSearch.toLowerCase().trim())
    );

    const toggleRow = (id: number) => {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    const toggleAll = () => {
        if (selectedIds.length === reportData.length) {
            setSelectedIds([]);
        } else {
            setSelectedIds(reportData.map((r) => r.id));
        }
    };

    const selectedRows = reportData.filter((r) => selectedIds.includes(r.id));

    const handleExport = () => {
        if (!selectedRows.length) {
            toast.error('Please select at least one record');
            return;
        }
        exportToExcel(selectedRows, submittedTerms, 'Fee-Defaulter-Report');
    };

    const handlePrint = () => {
        if (!selectedRows.length) {
            toast.error('Please select at least one record');
            return;
        }

        const feeTermColumns = submittedTerms.map((term) => term.fmT_Name);

        const columns = ['Sl No', 'Student Name', 'Adm.No', 'Class', 'Section', ...feeTermColumns, 'Total Amount'];

        const printableRows = selectedRows.map((row, index) => {
            const feeTermData: Record<string, number | string> = {};
            submittedTerms.forEach((term) => {
                const val = getRowTermValue(row.raw, term.fmT_Name);
                feeTermData[term.fmT_Name] = val !== undefined && val !== '' ? val : '';
            });

            return {
                'Sl No': index + 1,
                'Student Name': row.studentName,
                'Adm.No': row.regNo,
                Class: row.class,
                Section: row.section,
                ...feeTermData,
                'Total Amount': row.totalAmount
            };
        });

        printTabl(columns, printableRows);
    };

    const onSubmit: SubmitHandler<FormFields | any> = async (data: FormFields) => {
        setReportLoading(true);

        const activeTerms = (masterTerms?.data ?? []).filter((term) => (data.terms || []).includes(term.fmT_Id.toString()));

        try {
            const payload = {
                ASMAY_Id: data.academicYearId === 'all' ? 0 : Number(data.academicYearId) || 0,
                fillclasflg: data.classId === 'all' ? 0 : Number(data.classId) || 0,
                fillseccls: data.sectionId === 'all' ? 0 : Number(data.sectionId) || 0,
                FMT_Ids: (data.terms || []).map((id) => Number(id)).filter((id) => !Number.isNaN(id)),
                typeofrpt: data.reportType,
                Amst_Id: data.reportType === 'Individual' && data.studentId ? Number(data.studentId) || 0 : 0
            };

            const response = await getFeeDefaulterReportStthomas(payload);

            if (response?.success === false) {
                toast.error(response?.message || 'Failed to generate Fee Defaulter Report');
                setReportData([]);
                setSelectedIds([]);
                setShowReport(false);
                return;
            }

            const payloadData = response?.data && !Array.isArray(response.data) ? response.data : null;
            const rawReportRows = Array.isArray(response?.data)
                ? response.data
                : Array.isArray(payloadData?.getreportdata)
                  ? payloadData.getreportdata
                  : Array.isArray(payloadData?.getReportData)
                    ? payloadData.getReportData
                    : Array.isArray(payloadData?.data)
                      ? payloadData.data
                      : [];

            const rawTemplates: IFeeDefaulterTemplate[] = Array.isArray(payloadData?.getfeedefaultertemplate)
                ? payloadData.getfeedefaultertemplate
                : Array.isArray(payloadData?.getFeeDefaulterTemplate)
                  ? payloadData.getFeeDefaulterTemplate
                  : [];

            const normalizedRows: FeeDefaulterRow[] = rawReportRows.map((item: any, index: number) => ({
                id: Number(item.amsT_Id ?? item.amst_Id ?? item.AMST_Id ?? item.id ?? index + 1),
                studentName: String(item.StudentName ?? item.studentName ?? item.amsT_FirstName ?? '').trim(),
                regNo: String(item.AMST_AdmNo ?? item.amsT_AdmNo ?? item.admNo ?? item.regNo ?? ''),
                class: String(item.classname ?? item.className ?? item.class ?? item.asmcL_ClassName ?? ''),
                section: String(item.sectionname ?? item.sectionName ?? item.section ?? item.asmC_SectionName ?? ''),
                fatherName: String(item.FatherName ?? item.fatherName ?? item.amsT_FatherName ?? ''),
                mobileNo: String(item.AMST_MobileNo ?? item.amsT_MobileNo ?? item.mobileNo ?? ''),
                address: String(item.Address ?? item.address ?? ''),
                totalAmount: Number(item.Total ?? item.total ?? item.totalAmount ?? 0),
                raw: item
            }));

            setSubmittedTerms(activeTerms);
            setEmailTemplates(rawTemplates);
            setReportData(normalizedRows);
            setSelectedIds([]);

            if (normalizedRows.length === 0) {
                setShowReport(false);
                toast.info(response?.message || 'No Record Found');
                return;
            }

            setShowReport(true);
            toast.success(response?.message || 'Fee Defaulter Report generated successfully!');

            setTimeout(() => {
                window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
            }, 100);
        } catch (error: any) {
            toast.error(error?.message || 'Failed to generate Fee Defaulter Report');
            setReportData([]);
            setSelectedIds([]);
            setShowReport(false);
        } finally {
            setReportLoading(false);
        }
    };

    return (
        <div className='min-h-screen bg-gray-50 py-8'>
            <form onSubmit={handleSubmit(onSubmit)} className='space-y-6'>
                <div className='mx-auto max-w-7xl'>
                    <Card className='border-0 shadow-xl'>
                        <div className='p-8'>
                            <div className='mb-8'>
                                <div className='flex items-center justify-center'>
                                    <Card className='min-w-[400px] border bg-gray-50 p-5 shadow-sm'>
                                        <div className='flex justify-center gap-6'>
                                            {['All', 'Individual'].map((option) => (
                                                <Label key={option} className='flex cursor-pointer items-center gap-3'>
                                                    <Input
                                                        type='radio'
                                                        name='reportType'
                                                        checked={filters.reportType === option}
                                                        onChange={() => {
                                                            setFilters((prev) => ({ ...prev, reportType: option }));
                                                            setValue('reportType', option as 'All' | 'Individual');
                                                            setShowReport(false);
                                                            setReportData([]);
                                                            setSelectedIds([]);
                                                        }}
                                                        className='h-5 w-5 text-primary'
                                                    />
                                                    <span className='font-medium'>{option}</span>
                                                </Label>
                                            ))}
                                        </div>
                                    </Card>
                                </div>
                            </div>

                            {/* Form Fields in Two Columns */}
                            <div className='space-y-8'>
                                <div className='grid grid-cols-2 gap-8'>
                                    {/* Left Column */}
                                    <div className='space-y-8'>
                                        {/* Academic Year */}
                                        <div className='flex items-center gap-4'>
                                            <Label className='w-48 text-right font-medium'>
                                                Academic Year: <span className='text-red-500'>*</span>
                                            </Label>
                                            <div className='flex-1'>
                                                <Controller
                                                    name='academicYearId'
                                                    control={control}
                                                    render={({ field }) => (
                                                        <Select
                                                            onValueChange={(value) => {
                                                                field.onChange(value);
                                                                setFilters((prev) => ({ ...prev, academicYearId: value }));
                                                            }}
                                                            value={field.value?.toString() || ''}>
                                                            <SelectTrigger className='w-full'>
                                                                <SelectValue
                                                                    placeholder={loadingAcademic ? 'Loading...' : 'Select Academic Year'}
                                                                />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value='all'>All</SelectItem>
                                                                {academicYears.map((item) => (
                                                                    <SelectItem key={item.asmaY_Id} value={item.asmaY_Id.toString()}>
                                                                        {item.asmaY_Year}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                    )}
                                                />
                                                {errors.academicYearId && <FormError>{errors.academicYearId.message}</FormError>}
                                            </div>
                                        </div>

                                        {/* Class */}
                                        <div className='flex items-center gap-4'>
                                            <Label className='w-48 text-right font-medium'>
                                                Class: <span className='text-red-500'>*</span>
                                            </Label>
                                            <div className='flex-1'>
                                                <Controller
                                                    name='classId'
                                                    control={control}
                                                    render={({ field }) => (
                                                        <Select
                                                            onValueChange={(value) => {
                                                                field.onChange(value);
                                                                setFilters((prev) => ({ ...prev, classId: value, sectionId: '' }));
                                                                setValue('sectionId', '');
                                                            }}
                                                            value={field.value?.toString() || ''}>
                                                            <SelectTrigger className='w-full'>
                                                                <SelectValue placeholder='Select Class' />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value='all'>All</SelectItem>
                                                                {classes.map((item) => (
                                                                    <SelectItem key={item.asmcL_Id} value={item.asmcL_Id.toString()}>
                                                                        {item.asmcL_ClassName}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                    )}
                                                />
                                                {errors.classId && <FormError>{errors.classId.message}</FormError>}
                                            </div>
                                        </div>

                                        {/* Section */}
                                        <div className='flex items-center gap-4'>
                                            <Label className='w-48 text-right font-medium'>
                                                Section: <span className='text-red-500'>*</span>
                                            </Label>
                                            <div className='flex-1'>
                                                <Controller
                                                    name='sectionId'
                                                    control={control}
                                                    render={({ field }) => (
                                                        <Select
                                                            onValueChange={(value) => {
                                                                field.onChange(value);
                                                                setFilters((prev) => ({ ...prev, sectionId: value }));
                                                            }}
                                                            value={field.value?.toString() || ''}>
                                                            <SelectTrigger className='w-full'>
                                                                <SelectValue placeholder={SectionLoading ? 'Loading sections...' : 'Select Section'} />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value='all'>All</SelectItem>
                                                                {sections.map((item) => (
                                                                    <SelectItem key={item.asmS_Id} value={item.asmS_Id.toString()}>
                                                                        {item.asmC_SectionName}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                    )}
                                                />
                                                {errors.sectionId && <FormError>{errors.sectionId.message}</FormError>}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right Column */}
                                    <div className='space-y-8'>
                                        {/* Conditional: Name/RegNo options when Individual is selected */}
                                        {filters.reportType === 'Individual' && (
                                            <>
                                                {/* Name/RegNo Radio Buttons */}
                                                <div className='flex items-center gap-4'>
                                                    <Card className='w-full border bg-gray-50 p-5 shadow-sm'>
                                                        <div className='flex justify-center gap-6'>
                                                            {[
                                                                { value: 'NameRegNo', label: 'Name:Reg.No' },
                                                                { value: 'RegNoName', label: 'Reg.No:Name' }
                                                            ].map((option) => (
                                                                <Label
                                                                    key={option.value}
                                                                    className='flex cursor-pointer items-center gap-3'>
                                                                    <Input
                                                                        type='radio'
                                                                        name='filterdata'
                                                                        checked={filters.filterdata === option.value}
                                                                        onChange={() => {
                                                                            setFilters((prev) => ({
                                                                                ...prev,
                                                                                filterdata: option.value
                                                                            }));
                                                                            setValue(
                                                                                'filterdata',
                                                                                option.value as 'NameRegNo' | 'RegNoName'
                                                                            );
                                                                            setShowReport(false);
                                                                            setReportData([]);
                                                                            setSelectedIds([]);
                                                                        }}
                                                                        className='h-5 w-5 text-primary'
                                                                    />
                                                                    <span className='font-medium'>{option.label}</span>
                                                                </Label>
                                                            ))}
                                                        </div>
                                                    </Card>
                                                </div>

                                                {/* Student Name */}
                                                <div className='flex items-center gap-4'>
                                                    <Label className='w-48 text-right font-medium'>
                                                        Student Name: <span className='text-red-500'>*</span>
                                                    </Label>
                                                    <div className='flex-1'>
                                                        <Controller
                                                            name='studentId'
                                                            control={control}
                                                            render={({ field }) => {
                                                                const students = [
                                                                    { id: '1', name: 'John Doe', regNo: 'REG001' },
                                                                    { id: '2', name: 'Jane Smith', regNo: 'REG002' },
                                                                    { id: '3', name: 'Bob Johnson', regNo: 'REG003' }
                                                                ];

                                                                return (
                                                                    <Select
                                                                        onValueChange={field.onChange}
                                                                        value={field.value?.toString() || ''}>
                                                                        <SelectTrigger className='w-full'>
                                                                            <SelectValue placeholder='Select Student' />
                                                                        </SelectTrigger>
                                                                        <SelectContent>
                                                                            <SelectItem value='0'>Please Select Student</SelectItem>
                                                                            {students.map((student) => {
                                                                                const displayText =
                                                                                    filters.filterdata === 'NameRegNo'
                                                                                        ? `${student.name} (${student.regNo})`
                                                                                        : `${student.regNo} - ${student.name}`;

                                                                                return (
                                                                                    <SelectItem key={student.id} value={student.id}>
                                                                                        {displayText}
                                                                                    </SelectItem>
                                                                                );
                                                                            })}
                                                                        </SelectContent>
                                                                    </Select>
                                                                );
                                                            }}
                                                        />
                                                        {errors.studentId && <FormError>{errors.studentId.message}</FormError>}
                                                    </div>
                                                </div>
                                            </>
                                        )}
                                        <div className='flex items-center gap-4'>
                                            <Label className='w-48 text-right font-medium'>
                                                Fee Term: <span className='text-red-500'>*</span>
                                            </Label>

                                            <div className='mt-2 rounded-md border border-gray-300 bg-white p-3'>
                                                <InputText
                                                    placeholder='Search Term...'
                                                    value={termSearch}
                                                    onChange={(e) => setTermSearch(e.target.value)}
                                                    className='mb-3'
                                                />
                                                <div className='max-h-40 overflow-y-auto rounded-md border border-gray-300 p-1'>
                                                    {masterTermsLoading ? (
                                                        <div className='py-4 text-center text-gray-500 text-sm'>Loading Terms...</div>
                                                    ) : filteredTerms.length === 0 ? (
                                                        <div className='py-4 text-center text-gray-500 text-sm'>No terms found</div>
                                                    ) : (
                                                        filteredTerms.map((u) => {
                                                            const id = u.fmT_Id.toString();
                                                            const selected = fmH_Ids.includes(id);

                                                            return (
                                                                <div
                                                                    key={u.fmT_Id}
                                                                    onClick={() => toggleHead(id)}
                                                                    className={cn(
                                                                        'mb-1 flex cursor-pointer items-center gap-2 rounded-md border px-2 py-1.5 text-sm transition-all',
                                                                        selected
                                                                            ? 'border-primary bg-primary/5 text-primary'
                                                                            : 'border-gray-300 hover:border-primary/40'
                                                                    )}>
                                                                    {selected ? (
                                                                        <CheckSquare className='h-4 w-4 text-primary' />
                                                                    ) : (
                                                                        <Square className='h-4 w-4 text-gray-400' />
                                                                    )}
                                                                    <span>{u.fmT_Name}</span>
                                                                </div>
                                                            );
                                                        })
                                                    )}
                                                </div>
                                            </div>
                                            {errors.terms && <FormError>{errors.terms.message}</FormError>}
                                        </div>
                                    </div>
                                </div>

                                {/* Action Buttons */}
                                <div className='flex justify-end gap-4 border-t pt-8'>
                                    <Button
                                        size='lg'
                                        variant='outline'
                                        className='px-8'
                                        onClick={() => window.location.reload()}
                                        type='button'>
                                        Cancel
                                    </Button>
                                    <Button type='submit' disabled={isSubmitting || reportLoading} className='px-12'>
                                        {isSubmitting || reportLoading ? 'Generating...' : 'Generate Report'}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </Card>

                    {/* Report Section */}
                    {showReport && (
                        <CollapsibleSection defaultOpen={true}>
                            <div className='mt-8 rounded-lg border bg-white shadow-xl'>
                                {/* Header */}
                                <div className='flex items-center justify-between border-b bg-primary/5 px-8 py-6'>
                                    <div className='text-center'>
                                        <h2 className='font-bold text-2xl text-primary'>Fee Defaulter Report</h2>
                                    </div>
                                    <div className='flex gap-3'>
                                        <Button
                                            type='button'
                                            size='sm'
                                            className='h-8 w-auto px-3 text-xs'
                                            onClick={handleExport}
                                            disabled={!selectedRows.length}>
                                            Export Excel
                                        </Button>
                                        <Button
                                            type='button'
                                            size='sm'
                                            variant='outline'
                                            className='h-8 w-auto px-3 text-xs'
                                            onClick={handlePrint}
                                            disabled={!selectedRows.length}>
                                            Print
                                        </Button>
                                    </div>
                                </div>

                                {/* TABLE */}
                                <div className='overflow-x-auto'>
                                    <table className='w-full border-collapse text-sm'>
                                        <thead className='bg-primary text-white'>
                                            <tr>
                                                <th className='border px-4 py-3 text-center'>
                                                    <input
                                                        type='checkbox'
                                                        checked={selectedIds.length === reportData.length && reportData.length > 0}
                                                        onChange={toggleAll}
                                                    />
                                                </th>
                                                <th className='border px-4 py-3'>Sl No</th>
                                                <th className='border px-4 py-3'>Student Name</th>
                                                <th className='border px-4 py-3'>Adm.No</th>
                                                <th className='border px-4 py-3'>Class</th>
                                                <th className='border px-4 py-3'>Section</th>
                                                {submittedTerms.map((term) => {
                                                    return (
                                                        <th key={term.fmT_Id} className='border px-4 py-3'>
                                                            {term.fmT_Name}
                                                        </th>
                                                    );
                                                })}

                                                <th className='border px-4 py-3 text-right'>Total Amount</th>
                                                <th className='border px-4 py-3 text-right'> </th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {reportData.map((row, index) => (
                                                <tr
                                                    key={row.id}
                                                    className={
                                                        selectedIds.includes(row.id)
                                                            ? 'bg-blue-100'
                                                            : index % 2 === 0
                                                              ? 'bg-white'
                                                              : 'bg-gray-50'
                                                    }>
                                                    <td className='border px-4 py-2 text-center'>
                                                        <input
                                                            type='checkbox'
                                                            checked={selectedIds.includes(row.id)}
                                                            onChange={() => toggleRow(row.id)}
                                                        />
                                                    </td>
                                                    <td className='border px-4 py-2 text-center'>{index + 1}</td>
                                                    <td className='border px-4 py-2 font-semibold'>{row.studentName}</td>
                                                    <td className='border px-4 py-2 text-center'>{row.regNo}</td>
                                                    <td className='border px-4 py-2 text-center'>{row.class}</td>
                                                    <td className='border px-4 py-2 text-center'>{row.section}</td>
                                                    {submittedTerms.map((term) => {
                                                        const val = getRowTermValue(row.raw, term.fmT_Name);
                                                        return (
                                                            <td key={term.fmT_Id} className='border px-4 py-2 text-center'>
                                                                {val !== undefined && val !== '' ? val : ''}
                                                            </td>
                                                        );
                                                    })}
                                                    <td className='border px-4 py-2 text-right font-semibold'>
                                                        ₹{row.totalAmount.toLocaleString()}
                                                    </td>
                                                    <td className='border px-4 py-2 text-right font-semibold'>
                                                        <Button
                                                            type='button'
                                                            className='px-4'
                                                            onClick={() => {
                                                                setSelectedPrintStudent({
                                                                    studentName: row.studentName,
                                                                    regNo: row.regNo,
                                                                    class: row.class,
                                                                    section: row.section,
                                                                    fatherName: row.fatherName,
                                                                    mobileNo: row.mobileNo,
                                                                    address: row.address,
                                                                    totalAmount: row.totalAmount
                                                                });
                                                                setShowPrint(true);
                                                            }}>
                                                            Print
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    {showPrint && (
                                        <DataTablePrint
                                            onClose={() => {
                                                setShowPrint(false);
                                                setSelectedPrintStudent(null);
                                            }}
                                            student={selectedPrintStudent}
                                            templates={emailTemplates}
                                            termNames={submittedTerms.map((term) => term.fmT_Name)}
                                        />
                                    )}
                                </div>
                            </div>
                        </CollapsibleSection>
                    )}
                </div>
            </form>
        </div>
    );
}
