'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/extension/field';
import { ActionButtons } from '@/components/ui/form/action-buttons';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from '@/components/ui/select';
import {
    BookOpenCheck,
    Check,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    ChevronUp,
    Loader2,
    RefreshCw,
    RotateCcw,
    Save,
    Search,
    X
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import Swal from 'sweetalert2';
import {
    deactivateClgExamSubjectWizard,
    getClgExamSubjectWizardDetails,
    getClgWizardBranches,
    getClgWizardSchemeTypes,
    getClgWizardSemesters,
    getClgWizardSubjectGroups,
    getClgWizardSubjectSchemes,
    saveClgExamSubjectWizard
} from './actions';
import type {
    IClgBranch,
    IClgCourse,
    IClgGrade,
    IClgSchemeExamRow,
    IClgSchemeType,
    IClgSemester,
    IClgSubjectConfigItem,
    IClgSubjectScheme,
    IClgWizardExam,
    IClgWizardSubject
} from './types';

function toDateInputValue(isoDate?: string): string {
    if (!isoDate) return '';
    return String(isoDate).slice(0, 10);
}

function formatDateDisplay(isoDate?: string): string {
    if (!isoDate) return '--';
    const datePart = String(isoDate).slice(0, 10);
    const parts = datePart.split('-');
    if (parts.length !== 3) return datePart;
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

export default function ClgExamSubjectWizardPage() {
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    // Dropdown master lists
    const [courses, setCourses] = useState<IClgCourse[]>([]);
    const [branches, setBranches] = useState<IClgBranch[]>([]);
    const [semesters, setSemesters] = useState<IClgSemester[]>([]);
    const [subjectSchemes, setSubjectSchemes] = useState<IClgSubjectScheme[]>([]);
    const [schemeTypes, setSchemeTypes] = useState<IClgSchemeType[]>([]);
    const [grades, setGrades] = useState<IClgGrade[]>([]);
    const [exams, setExams] = useState<IClgWizardExam[]>([]);
    const [gridRows, setGridRows] = useState<IClgSchemeExamRow[]>([]);

    // Form state
    const [ecysEId, setEcysEId] = useState(0);
    const [amcOId, setAmcOId] = useState('');
    const [amBId, setAmBId] = useState('');
    const [amsEId, setAmsEId] = useState('');
    const [acsSId, setAcsSId] = useState('');
    const [acsTId, setAcsTId] = useState('');
    const [emgRId, setEmgRId] = useState('');
    const [selectedExamIds, setSelectedExamIds] = useState<number[]>([]);
    const [attendanceFrom, setAttendanceFrom] = useState('');
    const [attendanceTo, setAttendanceTo] = useState('');
    const [subExamFlg, setSubExamFlg] = useState(false);
    const [subSubjectFlg, setSubSubjectFlg] = useState(false);

    // Optional subject mapping section (for exm_subjects_list in savedetails payload)
    const [subjectConfigs, setSubjectConfigs] = useState<IClgSubjectConfigItem[]>([]);
    const [showSubjectsSection, setShowSubjectsSection] = useState(false);

    // Grid search & pagination
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const buildSubjectConfigs = useCallback((list: IClgWizardSubject[], defaultGradeId: number) => {
        return list.map((sub, idx) => ({
            selected: false,
            ISMS_Id: Number(sub.ismS_Id),
            subjectName: sub.ismS_SubjectName || '',
            subjectCode: sub.ismS_SubjectCode || '',
            EMGR_Id: defaultGradeId,
            ECYSES_MaxMarks: 100,
            ECYSES_MinMarks: 35,
            ECYSES_MarksEntryMax: 100,
            ECYSES_SubExamFlg: false,
            ECYSES_SubSubjectFlg: false,
            ECYSES_MarksGradeEntryFlg: false,
            ECYSES_MarksDisplayFlg: true,
            ECYSES_GradeDisplayFlg: true,
            ECYSES_AplResultFlg: true,
            ECYSES_SubjectOrder: sub.ismS_OrderFlag ?? idx + 1
        }));
    }, []);

    // Load all onload GET APIs in parallel
    const loadInitialData = useCallback(async () => {
        try {
            setIsLoading(true);
            const [detailsRes, branchRes, semesterRes, schemeRes, schemeTypeRes, subjectGroupRes] =
                await Promise.all([
                    getClgExamSubjectWizardDetails(),
                    getClgWizardBranches(),
                    getClgWizardSemesters(),
                    getClgWizardSubjectSchemes(),
                    getClgWizardSchemeTypes(),
                    getClgWizardSubjectGroups()
                ]);

            console.log('[ClgExamSubjectWizard] loadInitialData:', {
                detailsRes,
                branchCount: branchRes.data?.length,
                semesterCount: semesterRes.data?.length,
                schemeCount: schemeRes.data?.length,
                schemeTypeCount: schemeTypeRes.data?.length,
                subjectGroupCount: subjectGroupRes.data?.length
            });

            const d = detailsRes.data;
            if (!detailsRes.success || !d) {
                toast.error(detailsRes.message || 'Failed to load exam subject wizard details');
            }

            setCourses(d?.courseslist || []);
            setBranches(branchRes.data?.length ? branchRes.data : d?.branchlist || []);
            setSemesters(semesterRes.data?.length ? semesterRes.data : d?.semisters || []);
            setSubjectSchemes(schemeRes.data?.length ? schemeRes.data : d?.subjectshemalist || []);
            setSchemeTypes(schemeTypeRes.data?.length ? schemeTypeRes.data : d?.schmetypelist || []);
            setGrades(d?.gradelist || []);

            const rawExamItems = subjectGroupRes.data?.length
                ? subjectGroupRes.data
                : d?.examlist || [];
            setExams(
                rawExamItems.map((item: any) => ({
                    ...item,
                    emE_Id: Number(item.emG_Id ?? item.emE_Id ?? 0),
                    emE_ExamName: item.emG_GroupName ?? item.emE_ExamName ?? ''
                }))
            );
            setGridRows(d?.scheme_exams || []);

            const defaultGradeId = d?.gradelist?.[0]?.emgR_Id ? Number(d.gradelist[0].emgR_Id) : 0;
            setSubjectConfigs(buildSubjectConfigs(d?.subjectlist || [], defaultGradeId));
        } catch (error: any) {
            toast.error(error?.message || 'Error loading exam subject wizard data');
        } finally {
            setIsLoading(false);
        }
    }, [buildSubjectConfigs]);

    useEffect(() => {
        loadInitialData();
    }, [loadInitialData]);

    const handleCancel = () => {
        setEcysEId(0);
        setAmcOId('');
        setAmBId('');
        setAmsEId('');
        setAcsSId('');
        setAcsTId('');
        setEmgRId('');
        setSelectedExamIds([]);
        setAttendanceFrom('');
        setAttendanceTo('');
        setSubExamFlg(false);
        setSubSubjectFlg(false);
        setSubjectConfigs((prev) => prev.map((s) => ({ ...s, selected: false })));
    };

    const handleToggleExam = (examId: number, checked: boolean) => {
        setSelectedExamIds((prev) =>
            checked ? (prev.includes(examId) ? prev : [...prev, examId]) : prev.filter((id) => id !== examId)
        );
    };

    const handleToggleAllExams = (checked: boolean) => {
        if (checked) {
            setSelectedExamIds(exams.map((e) => Number(e.emE_Id)));
        } else {
            setSelectedExamIds([]);
        }
    };

    const handleSubjectChange = (
        ismsId: number,
        field: keyof IClgSubjectConfigItem,
        value: any
    ) => {
        setSubjectConfigs((prev) =>
            prev.map((item) => (item.ISMS_Id === ismsId ? { ...item, [field]: value } : item))
        );
    };

    const handleEditRow = (row: IClgSchemeExamRow) => {
        setEcysEId(Number(row.ecysE_Id || 0));
        setAmcOId(row.amcO_Id ? String(row.amcO_Id) : '');
        setAmBId(row.amB_Id ? String(row.amB_Id) : '');
        setAmsEId(row.amsE_Id ? String(row.amsE_Id) : '');
        setAcsSId(row.acsS_Id ? String(row.acsS_Id) : '');
        setAcsTId(row.acsT_Id ? String(row.acsT_Id) : '');
        setEmgRId(row.emgR_Id ? String(row.emgR_Id) : '');
        setSelectedExamIds(row.emE_Id ? [Number(row.emE_Id)] : []);
        setAttendanceFrom(toDateInputValue(row.ecysE_AttendanceFromDate));
        setAttendanceTo(toDateInputValue(row.ecysE_AttendanceToDate));
        setSubExamFlg(Boolean(row.ecysE_SubExamFlg));
        setSubSubjectFlg(Boolean(row.ecysE_SubSubjectFlg));
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleToggleActive = async (row: IClgSchemeExamRow) => {
        const isActive = row.ecysE_ActiveFlg === true || (row.ecysE_ActiveFlg as any) === 1;
        const actionText = isActive ? 'Deactivate' : 'Activate';
        const pastActionText = isActive ? 'Deactivated' : 'Activated';

        const result = await Swal.fire({
            title: 'Are you sure?',
            text: `Do you want to ${actionText} record?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: isActive ? '#d33' : '#10b981',
            cancelButtonColor: '#6b7280',
            confirmButtonText: `Yes, ${actionText} it!`
        });

        if (!result.isConfirmed) {
            Swal.fire({
                icon: 'info',
                title: 'Cancelled',
                text: `Record ${actionText} Cancelled`
            });
            return;
        }

        try {
            const response = await deactivateClgExamSubjectWizard(row.ecysE_Id);
            const resData = response?.data;

            if (resData?.already_cnt === true) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Dependency Warning',
                    text: response?.message || 'You Can Not Deactivate This Record, It Has Dependency'
                });
            } else if (resData?.returnval === true || (response.success && resData?.returnval !== false)) {
                handleCancel();
                await loadInitialData();
                Swal.fire({
                    icon: 'success',
                    title: 'Success',
                    text: `${pastActionText} successfully`
                });
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'Failed',
                    text: response?.message || `Record ${actionText} Failed`
                });
            }
        } catch (err: any) {
            toast.error(err?.message || 'Error updating status');
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!amcOId) {
            toast.error('Please select Course');
            return;
        }
        if (!amBId) {
            toast.error('Please select Branch');
            return;
        }
        if (!amsEId) {
            toast.error('Please select Semester');
            return;
        }
        if (!acsSId) {
            toast.error('Please select Subject Scheme');
            return;
        }
        if (!acsTId) {
            toast.error('Please select Scheme Type');
            return;
        }
        if (!emgRId) {
            toast.error('Please select Grade');
            return;
        }
        if (selectedExamIds.length === 0) {
            toast.error('Please select at least one Exam');
            return;
        }
        if (!attendanceFrom || !attendanceTo) {
            toast.error('Please select Attendance From and Attendance To dates');
            return;
        }
        if (attendanceTo < attendanceFrom) {
            toast.error('Attendance To date must be on or after Attendance From date');
            return;
        }

        const selectedSubjects = subjectConfigs
            .filter((s) => s.selected)
            .map((s) => ({
                ISMS_Id: Number(s.ISMS_Id),
                EMGR_Id: Number(s.EMGR_Id || emgRId),
                ECYSES_MaxMarks: Number(s.ECYSES_MaxMarks || 0),
                ECYSES_MinMarks: Number(s.ECYSES_MinMarks || 0),
                ECYSES_MarksEntryMax: Number(s.ECYSES_MarksEntryMax || 0),
                ECYSES_SubExamFlg: Boolean(s.ECYSES_SubExamFlg),
                ECYSES_SubSubjectFlg: Boolean(s.ECYSES_SubSubjectFlg),
                ECYSES_MarksGradeEntryFlg: Boolean(s.ECYSES_MarksGradeEntryFlg),
                ECYSES_MarksDisplayFlg: Boolean(s.ECYSES_MarksDisplayFlg),
                ECYSES_GradeDisplayFlg: Boolean(s.ECYSES_GradeDisplayFlg),
                ECYSES_AplResultFlg: Boolean(s.ECYSES_AplResultFlg),
                ECYSES_SubjectOrder: Number(s.ECYSES_SubjectOrder || 1)
            }));

        const payload = {
            ECYSE_Id: Number(ecysEId || 0),
            EME_Id: ecysEId > 0 ? Number(selectedExamIds[0] || 0) : 0,
            AMCO_Id: Number(amcOId),
            AMB_Id: Number(amBId),
            AMSE_Id: Number(amsEId),
            ACSS_Id: Number(acsSId),
            ACST_Id: Number(acsTId),
            EMGR_Id: Number(emgRId),
            ECYSE_AttendanceFromDate: `${attendanceFrom}T00:00:00`,
            ECYSE_AttendanceToDate: `${attendanceTo}T00:00:00`,
            ECYSE_SubExamFlg: Boolean(subExamFlg),
            ECYSE_SubSubjectFlg: Boolean(subSubjectFlg),
            exams_list: selectedExamIds.map((id) => ({ EME_Id: Number(id) })),
            exm_subjects_list: selectedSubjects
        };

        try {
            setIsSaving(true);
            const response = await saveClgExamSubjectWizard(payload);
            const resData = response?.data;

            if (resData?.returnduplicatestatus === 'Duplicate') {
                Swal.fire({
                    icon: 'warning',
                    title: 'Duplicate Record',
                    text: response?.message || 'Record already exist'
                });
            } else if (resData?.returnval === true || (response.success && resData?.returnval !== false)) {
                handleCancel();
                await loadInitialData();
                Swal.fire({
                    icon: 'success',
                    title: 'Success',
                    text:
                        response?.message ||
                        (payload.ECYSE_Id > 0
                            ? 'Record updated successfully'
                            : 'Record saved successfully')
                });
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'Failed',
                    text: response?.message || 'Failed to save exam subject wizard record'
                });
            }
        } catch (error: any) {
            toast.error(error?.message || 'Error saving exam subject wizard record');
        } finally {
            setIsSaving(false);
        }
    };

    const filteredRows = useMemo(() => {
        if (!searchQuery.trim()) return gridRows;
        const q = searchQuery.toLowerCase().trim();
        return gridRows.filter((row) =>
            [
                row.amcO_CourseName,
                row.amB_BranchName,
                row.amsE_SEMName,
                row.schemetype,
                row.subjectscheme,
                row.emE_ExamName,
                row.emgR_GradeName
            ].some((val) => String(val || '').toLowerCase().includes(q))
        );
    }, [gridRows, searchQuery]);

    const totalPages = Math.ceil(filteredRows.length / pageSize) || 1;
    const paginatedRows = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filteredRows.slice(start, start + pageSize);
    }, [filteredRows, currentPage, pageSize]);

    const allExamsSelected = exams.length > 0 && selectedExamIds.length === exams.length;
    const selectedSubjectCount = subjectConfigs.filter((s) => s.selected).length;

    return (
        <div className='min-h-screen space-y-6 p-4 sm:p-6 lg:p-8'>
            {/* Page Header */}
            <div className='flex flex-col gap-2 border-b pb-2 sm:flex-row sm:items-center sm:justify-between'>
                <div>
                    <h1 className='font-bold text-2xl text-foreground tracking-tight'>
                        Exam-Subject Wizard
                    </h1>
                    <p className='text-muted-foreground text-sm'>
                        Map college courses, branches, semesters, subject schemes, exams, grades, and attendance dates
                    </p>
                </div>

                <div className='flex items-center gap-2'>
                    <button
                        type='button'
                        onClick={() => loadInitialData()}
                        disabled={isLoading}
                        className='inline-flex items-center gap-1.5 rounded-md border border-input bg-background px-3 py-1.5 font-medium text-xs shadow-sm transition-colors hover:bg-muted disabled:opacity-50'>
                        <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin text-primary' : ''}`} />
                        <span>Refresh</span>
                    </button>
                </div>
            </div>

            {/* Exam-Subject Wizard Form */}
            <Card className='border shadow-sm'>
                <CardHeader className='border-b bg-muted/20 pb-4'>
                    <CardTitle className='flex items-center gap-2 font-semibold text-base'>
                        <BookOpenCheck className='h-4 w-4 text-primary' />
                        <span>{ecysEId > 0 ? 'Edit Exam-Subject Wizard' : 'Exam-Subject Wizard'}</span>
                    </CardTitle>
                </CardHeader>

                <CardContent className='pt-6'>
                    {isLoading ? (
                        <div className='flex flex-col items-center justify-center gap-2 py-14 text-muted-foreground'>
                            <Loader2 className='h-6 w-6 animate-spin text-primary' />
                            <span className='text-sm'>Loading exam subject wizard data...</span>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className='space-y-6'>
                            <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
                                {/* Left Column */}
                                <div className='space-y-4'>
                                    {/* Course */}
                                    <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4'>
                                        <Label htmlFor='amcO_Id' className='font-medium text-sm sm:w-36'>
                                            Course <span className='text-destructive'>*</span>
                                        </Label>
                                        <div className='flex-1'>
                                            <Select value={amcOId} onValueChange={setAmcOId}>
                                                <SelectTrigger id='amcO_Id' className='w-full'>
                                                    <SelectValue placeholder='Select Course' />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {courses.length === 0 ? (
                                                        <SelectItem value='0' disabled>
                                                            No Courses found
                                                        </SelectItem>
                                                    ) : (
                                                        courses.map((c) => (
                                                            <SelectItem key={c.amcO_Id} value={String(c.amcO_Id)}>
                                                                {c.amcO_CourseName}
                                                            </SelectItem>
                                                        ))
                                                    )}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>

                                    {/* Branch */}
                                    <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4'>
                                        <Label htmlFor='amB_Id' className='font-medium text-sm sm:w-36'>
                                            Branch <span className='text-destructive'>*</span>
                                        </Label>
                                        <div className='flex-1'>
                                            <Select value={amBId} onValueChange={setAmBId}>
                                                <SelectTrigger id='amB_Id' className='w-full'>
                                                    <SelectValue placeholder='Select Branch' />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {branches.length === 0 ? (
                                                        <SelectItem value='0' disabled>
                                                            No Branches found
                                                        </SelectItem>
                                                    ) : (
                                                        branches.map((b) => (
                                                            <SelectItem key={b.amB_Id} value={String(b.amB_Id)}>
                                                                {b.amB_BranchName}
                                                            </SelectItem>
                                                        ))
                                                    )}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>

                                    {/* Semester */}
                                    <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4'>
                                        <Label htmlFor='amsE_Id' className='font-medium text-sm sm:w-36'>
                                            Semester <span className='text-destructive'>*</span>
                                        </Label>
                                        <div className='flex-1'>
                                            <Select value={amsEId} onValueChange={setAmsEId}>
                                                <SelectTrigger id='amsE_Id' className='w-full'>
                                                    <SelectValue placeholder='Select Semester' />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {semesters.length === 0 ? (
                                                        <SelectItem value='0' disabled>
                                                            No Semesters found
                                                        </SelectItem>
                                                    ) : (
                                                        semesters.map((s) => (
                                                            <SelectItem key={s.amsE_Id} value={String(s.amsE_Id)}>
                                                                {s.amsE_SEMName}
                                                            </SelectItem>
                                                        ))
                                                    )}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>

                                    {/* Subject Scheme */}
                                    <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4'>
                                        <Label htmlFor='acsS_Id' className='font-medium text-sm sm:w-36'>
                                            Subject Scheme <span className='text-destructive'>*</span>
                                        </Label>
                                        <div className='flex-1'>
                                            <Select value={acsSId} onValueChange={setAcsSId}>
                                                <SelectTrigger id='acsS_Id' className='w-full'>
                                                    <SelectValue placeholder='Select Subject Scheme' />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {subjectSchemes.length === 0 ? (
                                                        <SelectItem value='0' disabled>
                                                            No Subject Schemes found
                                                        </SelectItem>
                                                    ) : (
                                                        subjectSchemes.map((ss) => (
                                                            <SelectItem key={ss.acsS_Id} value={String(ss.acsS_Id)}>
                                                                {ss.acsS_SchmeName}
                                                            </SelectItem>
                                                        ))
                                                    )}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>

                                    {/* Scheme Type */}
                                    <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4'>
                                        <Label htmlFor='acsT_Id' className='font-medium text-sm sm:w-36'>
                                            Scheme Type <span className='text-destructive'>*</span>
                                        </Label>
                                        <div className='flex-1'>
                                            <Select value={acsTId} onValueChange={setAcsTId}>
                                                <SelectTrigger id='acsT_Id' className='w-full'>
                                                    <SelectValue placeholder='Select Scheme Type' />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {schemeTypes.length === 0 ? (
                                                        <SelectItem value='0' disabled>
                                                            No Scheme Types found
                                                        </SelectItem>
                                                    ) : (
                                                        schemeTypes.map((st) => (
                                                            <SelectItem key={st.acsT_Id} value={String(st.acsT_Id)}>
                                                                {st.acsT_SchmeType}
                                                            </SelectItem>
                                                        ))
                                                    )}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>

                                    {/* Exam Multi-Select Checkbox List */}
                                    <div className='flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-4'>
                                        <Label className='pt-1 font-medium text-sm sm:w-36'>
                                            Exam <span className='text-destructive'>*</span>
                                        </Label>
                                        <div className='flex-1 rounded-md border bg-background p-3'>
                                            {exams.length > 0 && (
                                                <label className='mb-2 flex cursor-pointer items-center gap-2 border-b pb-2 font-semibold text-xs'>
                                                    <Checkbox
                                                        checked={allExamsSelected}
                                                        onCheckedChange={(checked) =>
                                                            handleToggleAllExams(checked === true)
                                                        }
                                                    />
                                                    <span>Select All Exams</span>
                                                </label>
                                            )}
                                            <div className='max-h-36 space-y-2 overflow-y-auto'>
                                                {exams.length === 0 ? (
                                                    <p className='text-muted-foreground text-xs'>
                                                        No Exams found
                                                    </p>
                                                ) : (
                                                    exams.map((exam) => {
                                                        const id = Number(exam.emE_Id);
                                                        const checked = selectedExamIds.includes(id);
                                                        return (
                                                            <label
                                                                key={id}
                                                                className='flex cursor-pointer items-center gap-2 text-sm hover:text-primary'>
                                                                <Checkbox
                                                                    checked={checked}
                                                                    onCheckedChange={(val) =>
                                                                        handleToggleExam(id, val === true)
                                                                    }
                                                                />
                                                                <span>{exam.emE_ExamName}</span>
                                                            </label>
                                                        );
                                                    })
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Right Column */}
                                <div className='space-y-4'>
                                    {/* Grade */}
                                    <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4'>
                                        <Label htmlFor='emgR_Id' className='font-medium text-sm sm:w-36'>
                                            Grade <span className='text-destructive'>*</span>
                                        </Label>
                                        <div className='flex-1'>
                                            <Select value={emgRId} onValueChange={setEmgRId}>
                                                <SelectTrigger id='emgR_Id' className='w-full'>
                                                    <SelectValue placeholder='Select Grade' />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {grades.length === 0 ? (
                                                        <SelectItem value='0' disabled>
                                                            No Grades found
                                                        </SelectItem>
                                                    ) : (
                                                        grades.map((g) => (
                                                            <SelectItem key={g.emgR_Id} value={String(g.emgR_Id)}>
                                                                {g.emgR_GradeName}
                                                            </SelectItem>
                                                        ))
                                                    )}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>

                                    {/* Attendance From */}
                                    <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4'>
                                        <Label htmlFor='attendanceFrom' className='font-medium text-sm sm:w-36'>
                                            Attendance From <span className='text-destructive'>*</span>
                                        </Label>
                                        <div className='flex-1'>
                                            <input
                                                id='attendanceFrom'
                                                type='date'
                                                value={attendanceFrom}
                                                onChange={(e) => setAttendanceFrom(e.target.value)}
                                                className='h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus:outline-none focus:ring-1 focus:ring-primary'
                                            />
                                        </div>
                                    </div>

                                    {/* Attendance To */}
                                    <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4'>
                                        <Label htmlFor='attendanceTo' className='font-medium text-sm sm:w-36'>
                                            Attendance To <span className='text-destructive'>*</span>
                                        </Label>
                                        <div className='flex-1'>
                                            <input
                                                id='attendanceTo'
                                                type='date'
                                                value={attendanceTo}
                                                onChange={(e) => setAttendanceTo(e.target.value)}
                                                className='h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus:outline-none focus:ring-1 focus:ring-primary'
                                            />
                                        </div>
                                    </div>

                                    {/* Sub Exam / Sub Subject Flags */}
                                    <div className='flex flex-wrap items-center justify-center gap-6 rounded-md border bg-muted/20 px-4 py-3'>
                                        <label className='flex cursor-pointer items-center gap-2 font-medium text-sm'>
                                            <Checkbox
                                                checked={subExamFlg}
                                                onCheckedChange={(val) => setSubExamFlg(val === true)}
                                            />
                                            <span>Sub Exam Applicable</span>
                                        </label>

                                        <label className='flex cursor-pointer items-center gap-2 font-medium text-sm'>
                                            <Checkbox
                                                checked={subSubjectFlg}
                                                onCheckedChange={(val) => setSubSubjectFlg(val === true)}
                                            />
                                            <span>Sub Subject Applicable</span>
                                        </label>
                                    </div>

                                    {/* Optional Subjects Mapping Toggle */}
                                    <div className='rounded-md border'>
                                        <button
                                            type='button'
                                            onClick={() => setShowSubjectsSection((v) => !v)}
                                            className='flex w-full items-center justify-between px-4 py-2.5 font-medium text-sm hover:bg-muted/30'>
                                            <span>
                                                Subject Marks Mapping ({selectedSubjectCount} selected)
                                            </span>
                                            {showSubjectsSection ? (
                                                <ChevronUp className='h-4 w-4' />
                                            ) : (
                                                <ChevronDown className='h-4 w-4' />
                                            )}
                                        </button>

                                        {showSubjectsSection && (
                                            <div className='max-h-56 overflow-auto border-t'>
                                                <table className='w-full border-collapse text-left text-xs'>
                                                    <thead className='sticky top-0 bg-muted/70'>
                                                        <tr className='border-b font-semibold text-muted-foreground'>
                                                            <th className='w-10 px-2 py-2 text-center'>#</th>
                                                            <th className='px-2 py-2'>Subject</th>
                                                            <th className='w-16 px-2 py-2 text-center'>Max</th>
                                                            <th className='w-16 px-2 py-2 text-center'>Min</th>
                                                            <th className='w-16 px-2 py-2 text-center'>Entry Max</th>
                                                            <th className='w-14 px-2 py-2 text-center'>Order</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className='divide-y'>
                                                        {subjectConfigs.length === 0 ? (
                                                            <tr>
                                                                <td
                                                                    colSpan={6}
                                                                    className='py-6 text-center text-muted-foreground'>
                                                                    No subjects found
                                                                </td>
                                                            </tr>
                                                        ) : (
                                                            subjectConfigs.map((sub) => (
                                                                <tr key={sub.ISMS_Id} className='hover:bg-muted/20'>
                                                                    <td className='px-2 py-1.5 text-center'>
                                                                        <Checkbox
                                                                            checked={sub.selected}
                                                                            onCheckedChange={(val) =>
                                                                                handleSubjectChange(
                                                                                    sub.ISMS_Id,
                                                                                    'selected',
                                                                                    val === true
                                                                                )
                                                                            }
                                                                        />
                                                                    </td>
                                                                    <td className='px-2 py-1.5 font-medium'>
                                                                        {sub.subjectName}
                                                                    </td>
                                                                    <td className='px-1 py-1.5'>
                                                                        <input
                                                                            type='number'
                                                                            value={sub.ECYSES_MaxMarks}
                                                                            onChange={(e) =>
                                                                                handleSubjectChange(
                                                                                    sub.ISMS_Id,
                                                                                    'ECYSES_MaxMarks',
                                                                                    Number(e.target.value)
                                                                                )
                                                                            }
                                                                            className='w-full rounded border px-1.5 py-0.5 text-center text-xs'
                                                                        />
                                                                    </td>
                                                                    <td className='px-1 py-1.5'>
                                                                        <input
                                                                            type='number'
                                                                            value={sub.ECYSES_MinMarks}
                                                                            onChange={(e) =>
                                                                                handleSubjectChange(
                                                                                    sub.ISMS_Id,
                                                                                    'ECYSES_MinMarks',
                                                                                    Number(e.target.value)
                                                                                )
                                                                            }
                                                                            className='w-full rounded border px-1.5 py-0.5 text-center text-xs'
                                                                        />
                                                                    </td>
                                                                    <td className='px-1 py-1.5'>
                                                                        <input
                                                                            type='number'
                                                                            value={sub.ECYSES_MarksEntryMax}
                                                                            onChange={(e) =>
                                                                                handleSubjectChange(
                                                                                    sub.ISMS_Id,
                                                                                    'ECYSES_MarksEntryMax',
                                                                                    Number(e.target.value)
                                                                                )
                                                                            }
                                                                            className='w-full rounded border px-1.5 py-0.5 text-center text-xs'
                                                                        />
                                                                    </td>
                                                                    <td className='px-1 py-1.5'>
                                                                        <input
                                                                            type='number'
                                                                            value={sub.ECYSES_SubjectOrder}
                                                                            onChange={(e) =>
                                                                                handleSubjectChange(
                                                                                    sub.ISMS_Id,
                                                                                    'ECYSES_SubjectOrder',
                                                                                    Number(e.target.value)
                                                                                )
                                                                            }
                                                                            className='w-full rounded border px-1.5 py-0.5 text-center text-xs'
                                                                        />
                                                                    </td>
                                                                </tr>
                                                            ))
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </div>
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
                                            <span>{ecysEId > 0 ? 'Update' : 'Save'}</span>
                                        </>
                                    )}
                                </Button>

                                <Button
                                    type='button'
                                    variant='outline'
                                    onClick={handleCancel}
                                    disabled={isSaving}
                                    className='w-auto min-w-[110px] gap-2'>
                                    <RotateCcw className='h-4 w-4' />
                                    <span>Cancel</span>
                                </Button>
                            </div>
                        </form>
                    )}
                </CardContent>
            </Card>

            {/* Grid View */}
            <Card className='border shadow-sm'>
                <CardHeader className='border-b bg-muted/20 pb-4'>
                    <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
                        <CardTitle className='font-semibold text-base'>Grid View</CardTitle>

                        <div className='flex flex-wrap items-center gap-3'>
                            <div className='relative w-full sm:w-64'>
                                <Search className='absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground' />
                                <input
                                    type='text'
                                    autoComplete='off'
                                    placeholder='Search records...'
                                    value={searchQuery}
                                    onChange={(e) => {
                                        setSearchQuery(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    className='w-full rounded-md border bg-background py-1.5 pr-4 pl-9 text-xs shadow-xs focus:outline-none focus:ring-1 focus:ring-primary'
                                />
                            </div>

                            <div className='flex items-center gap-1.5'>
                                <span className='whitespace-nowrap text-muted-foreground text-xs'>
                                    Page Size:
                                </span>
                                <select
                                    value={pageSize}
                                    onChange={(e) => {
                                        setPageSize(Number(e.target.value));
                                        setCurrentPage(1);
                                    }}
                                    className='rounded-md border bg-background px-2 py-1.5 text-xs shadow-xs focus:outline-none focus:ring-1 focus:ring-primary'>
                                    <option value={5}>5</option>
                                    <option value={10}>10</option>
                                    <option value={15}>15</option>
                                    <option value={25}>25</option>
                                    <option value={50}>50</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </CardHeader>

                <CardContent className='p-0'>
                    <div className='overflow-x-auto'>
                        <table className='w-full border-collapse text-left text-xs'>
                            <thead>
                                <tr className='select-none border-b bg-muted/40 font-semibold text-muted-foreground'>
                                    <th className='w-14 px-3 py-3 text-center'>SL NO</th>
                                    <th className='px-3 py-3'>Course</th>
                                    <th className='px-3 py-3'>Branch</th>
                                    <th className='px-3 py-3'>Semester</th>
                                    <th className='px-3 py-3'>Scheme Type</th>
                                    <th className='px-3 py-3'>Subject Scheme</th>
                                    <th className='px-3 py-3'>Exam Name</th>
                                    <th className='px-3 py-3'>Grade Name</th>
                                    <th className='px-3 py-3 text-center'>Attendance From</th>
                                    <th className='px-3 py-3 text-center'>Attendance To</th>
                                    <th className='px-3 py-3 text-center'>Sub-Exam</th>
                                    <th className='px-3 py-3 text-center'>Sub-Subject</th>
                                    <th className='w-44 px-3 py-3 text-center'>Actions</th>
                                </tr>
                            </thead>
                            <tbody className='divide-y'>
                                {isLoading ? (
                                    <tr>
                                        <td colSpan={13} className='py-12 text-center text-muted-foreground'>
                                            <div className='flex flex-col items-center justify-center gap-2'>
                                                <Loader2 className='h-6 w-6 animate-spin text-primary' />
                                                <span>Loading records...</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : paginatedRows.length === 0 ? (
                                    <tr>
                                        <td colSpan={13} className='py-10 text-center text-muted-foreground'>
                                            No Exam-Subject Wizard records found
                                        </td>
                                    </tr>
                                ) : (
                                    paginatedRows.map((row, idx) => {
                                        const slNo = (currentPage - 1) * pageSize + idx + 1;
                                        return (
                                            <tr key={row.ecysE_Id || idx} className='transition-colors hover:bg-muted/30'>
                                                <td className='px-3 py-3 text-center font-medium'>{slNo}</td>
                                                <td className='px-3 py-3 font-medium text-foreground'>
                                                    {row.amcO_CourseName || '--'}
                                                </td>
                                                <td className='px-3 py-3 text-muted-foreground'>
                                                    {row.amB_BranchName || '--'}
                                                </td>
                                                <td className='px-3 py-3 text-muted-foreground'>
                                                    {row.amsE_SEMName || '--'}
                                                </td>
                                                <td className='px-3 py-3 text-muted-foreground'>
                                                    {row.schemetype || '--'}
                                                </td>
                                                <td className='px-3 py-3 text-muted-foreground'>
                                                    {row.subjectscheme || '--'}
                                                </td>
                                                <td className='px-3 py-3 font-medium text-foreground'>
                                                    {row.emE_ExamName || '--'}
                                                </td>
                                                <td className='px-3 py-3 text-muted-foreground'>
                                                    {row.emgR_GradeName || '--'}
                                                </td>
                                                <td className='px-3 py-3 text-center text-muted-foreground'>
                                                    {formatDateDisplay(row.ecysE_AttendanceFromDate)}
                                                </td>
                                                <td className='px-3 py-3 text-center text-muted-foreground'>
                                                    {formatDateDisplay(row.ecysE_AttendanceToDate)}
                                                </td>
                                                <td className='px-3 py-3 text-center'>
                                                    {row.ecysE_SubExamFlg ? (
                                                        <span className='inline-flex items-center justify-center rounded-full bg-emerald-50 p-1 text-emerald-600 dark:bg-emerald-950/40'>
                                                            <Check className='h-3.5 w-3.5 stroke-[2.5]' />
                                                        </span>
                                                    ) : (
                                                        <span className='inline-flex items-center justify-center rounded-full bg-destructive/10 p-1 text-destructive'>
                                                            <X className='h-3.5 w-3.5 stroke-[2.5]' />
                                                        </span>
                                                    )}
                                                </td>
                                                <td className='px-3 py-3 text-center'>
                                                    {row.ecysE_SubSubjectFlg ? (
                                                        <span className='inline-flex items-center justify-center rounded-full bg-emerald-50 p-1 text-emerald-600 dark:bg-emerald-950/40'>
                                                            <Check className='h-3.5 w-3.5 stroke-[2.5]' />
                                                        </span>
                                                    ) : (
                                                        <span className='inline-flex items-center justify-center rounded-full bg-destructive/10 p-1 text-destructive'>
                                                            <X className='h-3.5 w-3.5 stroke-[2.5]' />
                                                        </span>
                                                    )}
                                                </td>
                                                <td className='px-3 py-3 text-center'>
                                                    <ActionButtons
                                                        rowData={row}
                                                        buttons={{ edit: true, toggle: true, delete: false }}
                                                        onEdit={handleEditRow}
                                                        onToggle={handleToggleActive}
                                                        toggleConditionKey='ecysE_ActiveFlg'
                                                        className='justify-center'
                                                    />
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination Footer */}
                    {!isLoading && filteredRows.length > 0 && (
                        <div className='flex flex-col items-center justify-between gap-3 border-t bg-muted/10 px-4 py-3 text-muted-foreground text-xs sm:flex-row'>
                            <div>
                                Showing {(currentPage - 1) * pageSize + 1} to{' '}
                                {Math.min(currentPage * pageSize, filteredRows.length)} of{' '}
                                {filteredRows.length} entries
                            </div>

                            <div className='flex items-center gap-1'>
                                <button
                                    type='button'
                                    onClick={() => setCurrentPage(1)}
                                    disabled={currentPage === 1}
                                    className='rounded-md p-1.5 hover:bg-muted disabled:pointer-events-none disabled:opacity-30'>
                                    <ChevronsLeft className='h-4 w-4' />
                                </button>
                                <button
                                    type='button'
                                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                    disabled={currentPage === 1}
                                    className='rounded-md p-1.5 hover:bg-muted disabled:pointer-events-none disabled:opacity-30'>
                                    <ChevronLeft className='h-4 w-4' />
                                </button>

                                <span className='px-2 font-medium text-foreground'>
                                    Page {currentPage} of {totalPages}
                                </span>

                                <button
                                    type='button'
                                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                    disabled={currentPage === totalPages}
                                    className='rounded-md p-1.5 hover:bg-muted disabled:pointer-events-none disabled:opacity-30'>
                                    <ChevronRight className='h-4 w-4' />
                                </button>
                                <button
                                    type='button'
                                    onClick={() => setCurrentPage(totalPages)}
                                    disabled={currentPage === totalPages}
                                    className='rounded-md p-1.5 hover:bg-muted disabled:pointer-events-none disabled:opacity-30'>
                                    <ChevronsRight className='h-4 w-4' />
                                </button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
