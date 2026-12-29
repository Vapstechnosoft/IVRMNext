'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { GenericDataTable, useDataTableProps } from '@/components/ui/data-table/generic-data-table';
import { Label } from '@/components/ui/extension/field';
import { FeesCustomMultiSelectBox } from '@/components/ui/feesmultiselect';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useClgScholarshipAcademicYears, useClgScholarshipRecords } from '@/hooks/fees/college/useClgstudentwiseSchoolershipadd';
import {
    getMappedConcessionHeads,
    getScholarshipBranches,
    getScholarshipCourses,
    getScholarshipSemesters,
    getScholarshipStudents,
    saveScholarshipHeadData
} from '@/server/fees/college/masters/clgstudentwiseschoolershipadd';
import type {
    IClgScholarshipAcademicYear,
    IClgScholarshipBranch,
    IClgScholarshipCourse,
    IClgScholarshipHeadItem,
    IClgScholarshipRecord,
    IClgScholarshipSemester,
    IClgScholarshipStudent
} from '@/types/fees/college/masters/clgstudentwiseschoolershipadd';
import { CreditCard, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { getClgScholarshipColumns } from './_components/columns';
import { ConcessionHeadsTable } from './_components/concession-heads-table';
import { DeleteScholarshipDialog } from './_components/delete-dialog';
import { StudentSingleSelectBox } from './_components/student-single-select';

function extractArrayData<T = any>(data: any, preferredKeys: string[] = []): T[] {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.$values)) return data.$values;
    if (Array.isArray(data.data)) return data.data;
    if (Array.isArray(data.data?.$values)) return data.data.$values;

    const source = data.data && typeof data.data === 'object' && !Array.isArray(data.data) ? data.data : data;

    for (const key of preferredKeys) {
        if (Array.isArray(source[key]) && source[key].length > 0) {
            return source[key];
        }
        if (Array.isArray(source[key]?.$values) && source[key].$values.length > 0) {
            return source[key].$values;
        }
    }

    for (const key of Object.keys(source)) {
        if (Array.isArray(source[key]) && source[key].length > 0) {
            return source[key];
        }
    }

    return [];
}

export default function ClgStudentwiseScholarshipAddPage() {
    // 1. Academic Years / Batches
    const { data: yearsResponse, isLoading: isLoadingYears } = useClgScholarshipAcademicYears();

    const academicYears = useMemo<IClgScholarshipAcademicYear[]>(() => {
        return extractArrayData<IClgScholarshipAcademicYear>(yearsResponse, ['adcyear', 'academicdrp', 'yearlist', 'fillyear']);
    }, [yearsResponse]);

    const [selectedYearId, setSelectedYearId] = useState<number | null>(null);

    // Auto-select current/first academic year once loaded
    useEffect(() => {
        if (!selectedYearId && academicYears.length > 0) {
            setSelectedYearId(academicYears[0].asmaY_Id);
        }
    }, [academicYears, selectedYearId]);

    // Saved records for the bottom grid
    const {
        data: recordsResponse,
        isLoading: isLoadingRecords,
        error: recordsError,
        refetchAll: refetchRecords
    } = useClgScholarshipRecords(selectedYearId ?? undefined);

    const savedRecords = useMemo<IClgScholarshipRecord[]>(() => {
        return extractArrayData<IClgScholarshipRecord>(recordsResponse, ['alldata', 'savedrecord', 'saveddata']);
    }, [recordsResponse]);

    // 2. Courses
    const [courses, setCourses] = useState<IClgScholarshipCourse[]>([]);
    const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
    const [isLoadingCourses, setIsLoadingCourses] = useState(false);

    // 3. Branches
    const [branches, setBranches] = useState<IClgScholarshipBranch[]>([]);
    const [selectedBranchIds, setSelectedBranchIds] = useState<string[]>([]);
    const [isLoadingBranches, setIsLoadingBranches] = useState(false);

    // 4. Semesters
    const [semesters, setSemesters] = useState<IClgScholarshipSemester[]>([]);
    const [selectedSemIds, setSelectedSemIds] = useState<string[]>([]);
    const [isLoadingSemesters, setIsLoadingSemesters] = useState(false);

    // 5. Students
    const [students, setStudents] = useState<IClgScholarshipStudent[]>([]);
    const [selectedStudent, setSelectedStudent] = useState<IClgScholarshipStudent | null>(null);
    const [isLoadingStudents, setIsLoadingStudents] = useState(false);

    // 6. Concession Heads Grid
    const [concessionHeads, setConcessionHeads] = useState<IClgScholarshipHeadItem[]>([]);
    const [isHeadsGridVisible, setIsHeadsGridVisible] = useState(false);
    const [isLoadingHeads, setIsLoadingHeads] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    // 7. Delete Record Dialog
    const [recordToDelete, setRecordToDelete] = useState<IClgScholarshipRecord | null>(null);

    // Validation flags
    const [submitted, setSubmitted] = useState(false);

    // When Academic Year changes, load Courses
    useEffect(() => {
        if (!selectedYearId) {
            setCourses([]);
            setSelectedCourseIds([]);
            setBranches([]);
            setSelectedBranchIds([]);
            setSemesters([]);
            setSelectedSemIds([]);
            setStudents([]);
            setSelectedStudent(null);
            setConcessionHeads([]);
            setIsHeadsGridVisible(false);
            return;
        }

        const fetchCourses = async () => {
            setIsLoadingCourses(true);
            try {
                const res = await getScholarshipCourses(selectedYearId);
                const list = extractArrayData<IClgScholarshipCourse>(res, ['courselist', 'Fillcourse', 'courses']);
                setCourses(list);
            } catch (err) {
                console.error('Error fetching courses:', err);
                toast.error('Failed to load courses for selected batch.');
            } finally {
                setIsLoadingCourses(false);
            }
        };

        fetchCourses();
    }, [selectedYearId]);

    // When Courses change, fetch Branches
    const handleCourseChange = async (vals: string[]) => {
        setSelectedCourseIds(vals);
        setBranches([]);
        setSelectedBranchIds([]);
        setSemesters([]);
        setSelectedSemIds([]);
        setStudents([]);
        setSelectedStudent(null);
        setConcessionHeads([]);
        setIsHeadsGridVisible(false);

        if (vals.length === 0 || !selectedYearId) return;

        setIsLoadingBranches(true);
        try {
            const res = await getScholarshipBranches({
                AsmayId: selectedYearId,
                AmcoIds: vals.map(Number)
            });
            const list = extractArrayData<IClgScholarshipBranch>(res, ['branchlist', 'fillbranch', 'branches']);
            setBranches(list);
            if (list.length === 0) {
                toast.info('No branches found for selected course(s).');
            }
        } catch (err) {
            console.error('Error fetching branches:', err);
            toast.error('Failed to load branches.');
        } finally {
            setIsLoadingBranches(false);
        }
    };

    // When Branches change, fetch Semesters
    const handleBranchChange = async (vals: string[]) => {
        setSelectedBranchIds(vals);
        setSemesters([]);
        setSelectedSemIds([]);
        setStudents([]);
        setSelectedStudent(null);
        setConcessionHeads([]);
        setIsHeadsGridVisible(false);

        if (vals.length === 0 || !selectedYearId) return;

        setIsLoadingSemesters(true);
        try {
            const res = await getScholarshipSemesters({
                AsmaY_Id: selectedYearId,
                AmcO_Ids: selectedCourseIds.map(Number),
                AmB_Ids: vals.map(Number)
            });
            const list = extractArrayData<IClgScholarshipSemester>(res, ['semesterlist', 'fillsemester', 'semesters']);
            setSemesters(list);
            if (list.length === 0) {
                toast.info('No semesters found for selected branch(es).');
            }
        } catch (err) {
            console.error('Error fetching semesters:', err);
            toast.error('Failed to load semesters.');
        } finally {
            setIsLoadingSemesters(false);
        }
    };

    // When Semesters change, fetch Students
    const handleSemesterChange = async (vals: string[]) => {
        setSelectedSemIds(vals);
        setStudents([]);
        setSelectedStudent(null);
        setConcessionHeads([]);
        setIsHeadsGridVisible(false);

        if (vals.length === 0 || !selectedYearId) return;

        setIsLoadingStudents(true);
        try {
            const res = await getScholarshipStudents({
                asmaY_Id: selectedYearId,
                amcO_Ids: selectedCourseIds.map(Number),
                amB_Ids: selectedBranchIds.map(Number),
                amsE_Ids: vals.map(Number)
            });
            const list = extractArrayData<IClgScholarshipStudent>(res, ['fillstudent', 'studentlist', 'students']);
            setStudents(list);
            if (list.length === 0) {
                toast.info('No records found for selected criteria.');
            }
        } catch (err) {
            console.error('Error fetching students:', err);
            toast.error('Failed to load students.');
        } finally {
            setIsLoadingStudents(false);
        }
    };

    // When Student is clicked
    const handleStudentSelect = (st: IClgScholarshipStudent) => {
        setSelectedStudent(st);
        setConcessionHeads([]);
        setIsHeadsGridVisible(false);
    };

    // Handle "Show" button click
    const handleShow = async () => {
        setSubmitted(true);

        if (!selectedYearId) {
            toast.error('Please select Batch (Academic Year).');
            return;
        }
        if (selectedCourseIds.length === 0) {
            toast.error('Please select at least one Course.');
            return;
        }
        if (selectedBranchIds.length === 0) {
            toast.error('Please select at least one Branch.');
            return;
        }
        if (selectedSemIds.length === 0) {
            toast.error('Please select at least one Semester.');
            return;
        }
        if (!selectedStudent) {
            toast.error('Please select a Student.');
            return;
        }

        setIsLoadingHeads(true);
        try {
            const res = await getMappedConcessionHeads({
                asmaY_Id: selectedYearId,
                amcO_Ids: selectedCourseIds.map(Number),
                amB_Ids: selectedBranchIds.map(Number),
                amsE_Ids: selectedSemIds.map(Number),
                amcsT_Ids: [selectedStudent.amcsT_Id]
            });

            const headsList = extractArrayData<IClgScholarshipHeadItem>(res, ['allgroupheaddata', 'headlist', 'heads']);

            if (headsList.length > 0) {
                // Initialize heads with amount and unchecked
                const formatted = headsList.map((item) => ({
                    ...item,
                    isSelected: false,
                    fcmaS_Amount: item.fcmaS_Amount !== undefined && item.fcmaS_Amount !== null ? String(item.fcmaS_Amount) : '0'
                }));
                setConcessionHeads(formatted);
                setIsHeadsGridVisible(true);
            } else {
                toast.info('No Records found. Kindly map Group with heads!!');
                setConcessionHeads([]);
                setIsHeadsGridVisible(false);
            }
        } catch (err) {
            console.error('Error fetching mapped concession heads:', err);
            toast.error('Failed to fetch mapped concession heads.');
            setIsHeadsGridVisible(false);
        } finally {
            setIsLoadingHeads(false);
        }
    };

    // Handle "Cancel" button click (clear form)
    const handleCancel = () => {
        setSubmitted(false);
        setSelectedCourseIds([]);
        setBranches([]);
        setSelectedBranchIds([]);
        setSemesters([]);
        setSelectedSemIds([]);
        setStudents([]);
        setSelectedStudent(null);
        setConcessionHeads([]);
        setIsHeadsGridVisible(false);
    };

    // Handle "Save" button click in concession heads table
    const handleSaveScholarship = async () => {
        if (!selectedYearId || !selectedStudent) {
            toast.error('Missing batch or student details.');
            return;
        }

        const selectedHeads = concessionHeads.filter((h) => !!h.isSelected);
        if (selectedHeads.length === 0) {
            toast.error('Please select at least one Fee Head to save scholarship amount.');
            return;
        }

        setIsSaving(true);
        try {
            const payload = {
                ASMAY_Id: selectedYearId,
                AMCST_Id: selectedStudent.amcsT_Id,
                savetmpdata: selectedHeads.map((h) => ({
                    FMG_Id: h.fmG_Id,
                    FMH_Id: h.fmH_Id,
                    FTI_Id: h.ftI_Id,
                    FCMAS_Id: h.fcmaS_Id,
                    FCMAS_Amount: Number(h.fcmaS_Amount) || 0
                }))
            };

            const res = await saveScholarshipHeadData(payload);

            const isSuccess =
                res?.success ||
                res?.returnval === 'updated' ||
                res?.data?.returnval === 'updated' ||
                res?.data?.returnval === 'saved_without_tuition_update';

            if (isSuccess) {
                toast.success('Record Saved/Updated Successfully');
                await refetchRecords();
                handleCancel();
            } else {
                toast.error(res?.message || 'Record Not Updated');
            }
        } catch (err: any) {
            console.error('Error saving scholarship:', err);
            toast.error(err?.message || 'Error occurred while saving scholarship data.');
        } finally {
            setIsSaving(false);
        }
    };

    // Setup DataTable properties for bottom grid
    const tableProps = useDataTableProps(savedRecords);
    const columns = useMemo(() => {
        return getClgScholarshipColumns({
            onDelete: (rec) => setRecordToDelete(rec)
        });
    }, []);

    return (
        <div className='min-h-screen pb-16'>
            <div className='container mx-auto max-w-7xl space-y-6 p-4'>
                {/* Header Action Bar */}
                <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
                    <div>
                        <h1 className='font-bold text-2xl text-foreground tracking-tight'>
                            College Loan From Institution & Scholership Amount Entry
                        </h1>
                        <p className='text-muted-foreground text-xs'>
                            Select academic criteria to assign scholarship amounts to college students.
                        </p>
                    </div>

                    {savedRecords.length > 0 && (
                        <Badge variant='secondary' className='w-fit font-semibold text-xs'>
                            Total Records: {savedRecords.length}
                        </Badge>
                    )}
                </div>

                {/* Card 1: Criteria Selection Form */}
                <Card className='border shadow-md'>
                    <CardHeader className='border-b bg-gray-50/50 px-5 py-3.5'>
                        <CardTitle className='font-bold text-gray-800 text-sm uppercase tracking-tight'>Select Academic Criteria</CardTitle>
                    </CardHeader>

                    <CardContent className='space-y-6 p-5'>
                        {/* Batch / Academic Year Row */}
                        <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
                            <div className='space-y-1.5'>
                                <Label className='font-semibold text-gray-700 text-xs'>
                                    Batch <span className='text-destructive'>*</span>
                                </Label>
                                <Select
                                    value={selectedYearId ? String(selectedYearId) : ''}
                                    onValueChange={(val) => setSelectedYearId(Number(val))}
                                    disabled={isLoadingYears}>
                                    <SelectTrigger className='h-9 bg-white text-xs'>
                                        <SelectValue placeholder='--Select Batch--' />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {academicYears.map((ay) => (
                                            <SelectItem key={ay.asmaY_Id} value={String(ay.asmaY_Id)} className='text-xs'>
                                                {ay.asmaY_Year}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {submitted && !selectedYearId && <span className='text-[11px] text-destructive'>Please Select Batch</span>}
                            </div>
                        </div>

                        {/* Multiselect Grid: Course, Branch, Semester, Students */}
                        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
                            {/* Course Multiselect */}
                            <FeesCustomMultiSelectBox
                                label='Course'
                                isRequired={true}
                                options={courses.map((c) => ({
                                    label: c.amcO_CourseName,
                                    value: String(c.amcO_Id)
                                }))}
                                value={selectedCourseIds}
                                onChange={handleCourseChange}
                                height='190px'
                                isSearchRequired={true}
                                isLoading={isLoadingCourses}
                                error={submitted && selectedCourseIds.length === 0 ? 'Please Select Course' : undefined}
                            />

                            {/* Branch Multiselect */}
                            <FeesCustomMultiSelectBox
                                label='Branch'
                                isRequired={true}
                                options={branches.map((b) => ({
                                    label: b.amB_BranchName,
                                    value: String(b.amB_Id)
                                }))}
                                value={selectedBranchIds}
                                onChange={handleBranchChange}
                                height='190px'
                                isSearchRequired={true}
                                isLoading={isLoadingBranches}
                                disabled={selectedCourseIds.length === 0}
                                error={submitted && selectedBranchIds.length === 0 ? 'Please Select Branch' : undefined}
                            />

                            {/* Semester Multiselect */}
                            <FeesCustomMultiSelectBox
                                label='Semester'
                                isRequired={true}
                                options={semesters.map((s) => ({
                                    label: s.amsE_SEMName,
                                    value: String(s.amsE_Id)
                                }))}
                                value={selectedSemIds}
                                onChange={handleSemesterChange}
                                height='190px'
                                isSearchRequired={true}
                                isLoading={isLoadingSemesters}
                                disabled={selectedBranchIds.length === 0}
                                error={submitted && selectedSemIds.length === 0 ? 'Please Select Semester' : undefined}
                            />

                            {/* Students Single Select */}
                            <StudentSingleSelectBox
                                label='Students'
                                isRequired={true}
                                students={students}
                                selectedStudentId={selectedStudent?.amcsT_Id ?? null}
                                onSelectStudent={handleStudentSelect}
                                height='190px'
                                isLoading={isLoadingStudents}
                                disabled={selectedSemIds.length === 0}
                                error={submitted && !selectedStudent ? 'Please Select Student' : undefined}
                            />
                        </div>

                        {/* Action Buttons */}
                        <div className='flex items-center justify-center gap-3 pt-2'>
                            <Button type='button' onClick={handleShow} disabled={isLoadingHeads} className='min-w-28 shadow-sm'>
                                <CreditCard className='mr-1.5 h-4 w-4' />
                                {isLoadingHeads ? 'Loading...' : 'Show'}
                            </Button>
                            <Button type='button' variant='outline' onClick={handleCancel} disabled={isLoadingHeads} className='min-w-28'>
                                <RotateCcw className='mr-1.5 h-4 w-4' />
                                Cancel
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* Card 2: Concession Heads Table (Show Grid) */}
                {isHeadsGridVisible && concessionHeads.length > 0 && (
                    <ConcessionHeadsTable
                        heads={concessionHeads}
                        onHeadsChange={setConcessionHeads}
                        onSave={handleSaveScholarship}
                        onCancel={handleCancel}
                        isSaving={isSaving}
                    />
                )}

                {/* Card 3: Saved Records Table (Student Wise Amount Entry) */}
                {savedRecords.length > 0 && (
                    <CollapsibleSection
                        title='Student Wise Amount Entry'
                        description='Historical student scholarship amount entry records'
                        defaultOpen={true}
                        variant='default'
                        size='lg'
                        className='shadow-lg'>
                        <GenericDataTable<IClgScholarshipRecord>
                            {...tableProps}
                            columns={columns}
                            isLoading={isLoadingRecords}
                            error={recordsError}
                            isSearchRequired={true}
                            loadingMessage='Loading scholarship records...'
                            noDataTitle='No Scholarship Records Found'
                            noDataDescription='Select academic criteria and click Show to add new student scholarship records.'
                        />
                    </CollapsibleSection>
                )}

                {/* Delete Dialog Modal */}
                {recordToDelete && (
                    <DeleteScholarshipDialog
                        record={recordToDelete}
                        isOpen={!!recordToDelete}
                        onClose={() => setRecordToDelete(null)}
                        onSuccess={() => refetchRecords()}
                    />
                )}
            </div>
        </div>
    );
}
