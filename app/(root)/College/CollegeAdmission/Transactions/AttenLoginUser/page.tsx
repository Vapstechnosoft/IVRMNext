'use client';

import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/extension/field';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
    useAttenLoginUserBranches,
    useAttenLoginUserCourses,
    useAttenLoginUserInitialData,
    useAttenLoginUserSemesters,
    useSaveAttenLoginUser,
    useToggleAttenLoginUserSubject,
    useViewAttenLoginUserSubjects
} from '@/hooks/college/useAttenLoginUser';
import type {
    IAttenLoginUserBranch,
    IAttenLoginUserCourse,
    IAttenLoginUserMappedSubject,
    IAttenLoginUserSavedRecord,
    IAttenLoginUserSection,
    IAttenLoginUserSemester,
    IAttenLoginUserStaff,
    IAttenLoginUserSubject,
    IAttenLoginUserTempRow,
    IAttenLoginUserTempSubject,
    IAttenLoginUserYear
} from '@/types/college/transactions';
import { Loader2, Plus, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import Swal from 'sweetalert2';
import { MappedSubjectsDialog } from './_components/mapped-subjects-dialog';
import { SavedRecordsTable } from './_components/saved-records-table';
import { SearchableCheckboxList } from './_components/searchable-checkbox-list';
import { StagingDetailsTable } from './_components/staging-details-table';

export default function AttenLoginUserPage() {
    const { data: initialData, isLoading: isInitialLoading } = useAttenLoginUserInitialData();
    const coursesMutation = useAttenLoginUserCourses();
    const branchesMutation = useAttenLoginUserBranches();
    const semestersMutation = useAttenLoginUserSemesters();
    const saveMutation = useSaveAttenLoginUser();
    const viewSubjectsMutation = useViewAttenLoginUserSubjects();
    const toggleSubjectMutation = useToggleAttenLoginUserSubject();

    // Master lists from initial API
    const [yearList, setYearList] = useState<IAttenLoginUserYear[]>([]);
    const [staffList, setStaffList] = useState<IAttenLoginUserStaff[]>([]);
    const [sectionList, setSectionList] = useState<IAttenLoginUserSection[]>([]);
    const [subjectList, setSubjectList] = useState<IAttenLoginUserSubject[]>([]);
    const [gridData, setGridData] = useState<IAttenLoginUserSavedRecord[]>([]);

    // Cascading lists
    const [courseList, setCourseList] = useState<IAttenLoginUserCourse[]>([]);
    const [branchList, setBranchList] = useState<IAttenLoginUserBranch[]>([]);
    const [semesterList, setSemesterList] = useState<IAttenLoginUserSemester[]>([]);

    // Form selections
    const [acaluId, setAcaluId] = useState<number>(0);
    const [asmayId, setAsmayId] = useState<string>('');
    const [hrmeId, setHrmeId] = useState<string>('');
    const [amcoId, setAmcoId] = useState<string>('');
    const [ambId, setAmbId] = useState<string>('');
    const [selectedSectionIds, setSelectedSectionIds] = useState<number[]>([]);
    const [selectedSemesterIds, setSelectedSemesterIds] = useState<number[]>([]);
    const [selectedSubjectIds, setSelectedSubjectIds] = useState<number[]>([]);

    // Checkbox search inputs
    const [sectionSearch, setSectionSearch] = useState('');
    const [semesterSearch, setSemesterSearch] = useState('');
    const [subjectSearch, setSubjectSearch] = useState('');

    // Staging & validation state
    const [selectedTemp, setSelectedTemp] = useState<IAttenLoginUserTempRow[]>([]);
    const [submitted, setSubmitted] = useState(false);

    // Mapped subjects modal state
    const [isPopupOpen, setIsPopupOpen] = useState(false);
    const [popupSubjects, setPopupSubjects] = useState<IAttenLoginUserMappedSubject[]>([]);
    const [activePopupRow, setActivePopupRow] = useState<IAttenLoginUserSavedRecord | null>(null);

    const hasAppliedInitialDefaultsRef = useRef(false);

    const fetchCourses = async (yearIdStr: string) => {
        if (!yearIdStr) {
            setCourseList([]);
            setAmcoId('');
            setBranchList([]);
            setAmbId('');
            setSemesterList([]);
            setSelectedSemesterIds([]);
            return;
        }
        const res = await coursesMutation.mutateAsync({ ASMAY_Id: Number(yearIdStr) });
        const list: IAttenLoginUserCourse[] = Array.isArray(res?.courselist) ? res.courselist : [];
        setCourseList(list);
        setAmcoId('');
        setBranchList([]);
        setAmbId('');
        setSemesterList([]);
        setSelectedSemesterIds([]);
    };

    // BindData equivalent on initial load / refetch
    useEffect(() => {
        if (!initialData) return;

        const years: IAttenLoginUserYear[] = Array.isArray(initialData.yearlist) ? initialData.yearlist : [];
        const staff: IAttenLoginUserStaff[] = Array.isArray(initialData.stafflist) ? initialData.stafflist : [];
        const sections: IAttenLoginUserSection[] = Array.isArray(initialData.sectionlist) ? initialData.sectionlist : [];
        const subjects: IAttenLoginUserSubject[] = Array.isArray(initialData.subjectlist) ? initialData.subjectlist : [];
        const saved: IAttenLoginUserSavedRecord[] = Array.isArray(initialData.saveddata) ? initialData.saveddata : [];

        setYearList(years);
        setStaffList(staff);
        setSectionList(sections);
        setSubjectList(subjects);
        setGridData(saved);

        if (!hasAppliedInitialDefaultsRef.current) {
            hasAppliedInitialDefaultsRef.current = true;
            const defaultYear = years.find((y) => y.Selected || y.selected);
            const defaultStaff = staff.find((s) => s.Selected || s.selected);
            if (defaultYear) {
                const defaultYearId = String(defaultYear.asmaY_Id);
                setAsmayId(defaultYearId);
                fetchCourses(defaultYearId);
            }
            if (defaultStaff) {
                setHrmeId(String(defaultStaff.hrmE_Id));
            }
        }
    }, [initialData]);

    const sectionOptions = useMemo(
        () => sectionList.map((s) => ({ id: Number(s.acmS_Id), label: s.acmS_SectionName })),
        [sectionList]
    );
    const semesterOptions = useMemo(
        () => semesterList.map((s) => ({ id: Number(s.amsE_Id), label: s.amsE_SEMName })),
        [semesterList]
    );
    const subjectOptions = useMemo(
        () => subjectList.map((s) => ({ id: Number(s.ismS_Id), label: s.ismS_SubjectName })),
        [subjectList]
    );

    const fetchBranches = async (yearIdStr: string, courseIdStr: string, preserveBranch = false) => {
        if (!courseIdStr) {
            setBranchList([]);
            setAmbId('');
            setSemesterList([]);
            setSelectedSemesterIds([]);
            return;
        }
        const res = await branchesMutation.mutateAsync({
            ASMAY_Id: Number(yearIdStr),
            AMCO_Id: Number(courseIdStr)
        });
        const list: IAttenLoginUserBranch[] = Array.isArray(res?.branchlist) ? res.branchlist : [];
        setBranchList(list);
        if (!preserveBranch) {
            setAmbId('');
            setSemesterList([]);
            setSelectedSemesterIds([]);
        }
    };

    const fetchSemesters = async (yearIdStr: string, courseIdStr: string, branchIdStr: string, editSemId?: number) => {
        if (!branchIdStr) {
            setSemesterList([]);
            setSelectedSemesterIds([]);
            return;
        }
        const res = await semestersMutation.mutateAsync({
            ASMAY_Id: Number(yearIdStr),
            AMCO_Id: Number(courseIdStr),
            AMB_Id: Number(branchIdStr)
        });
        const list: IAttenLoginUserSemester[] = Array.isArray(res?.semisterlist) ? res.semisterlist : [];
        setSemesterList(list);
        if (editSemId !== undefined) {
            const matched = list.some((s) => Number(s.amsE_Id) === Number(editSemId));
            setSelectedSemesterIds(matched ? [Number(editSemId)] : []);
        } else {
            setSelectedSemesterIds([]);
        }
    };

    const handleYearChange = (val: string) => {
        setAsmayId(val);
        fetchCourses(val);
    };

    const handleCourseChange = (val: string) => {
        setAmcoId(val);
        fetchBranches(asmayId, val, false);
    };

    const handleBranchChange = (val: string) => {
        setAmbId(val);
        fetchSemesters(asmayId, amcoId, val);
    };

    const handleToggleItem = (setter: React.Dispatch<React.SetStateAction<number[]>>, id: number, checked: boolean) => {
        setter((prev) => (checked ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((x) => x !== id)));
    };

    const handleClearTemp = (remainingTempCount = selectedTemp.length) => {
        if (remainingTempCount === 0) {
            setAsmayId('');
            setCourseList([]);
            setHrmeId('');
        }
        setAmcoId('');
        setBranchList([]);
        setAmbId('');
        setSemesterList([]);
        setSelectedSemesterIds([]);
        setSelectedSectionIds([]);
        setSelectedSubjectIds([]);
        setSectionSearch('');
        setSemesterSearch('');
        setSubjectSearch('');
        setSubmitted(false);
    };

    const handleClearAll = () => {
        setAcaluId(0);
        setSelectedTemp([]);
        handleClearTemp(0);
    };

    const isFormValid =
        Boolean(asmayId) &&
        Boolean(hrmeId) &&
        Boolean(amcoId) &&
        Boolean(ambId) &&
        selectedSectionIds.length > 0 &&
        selectedSemesterIds.length > 0 &&
        selectedSubjectIds.length > 0;

    // ADD (save_temp)
    const handleAddTemp = () => {
        if (!isFormValid) {
            setSubmitted(true);
            return;
        }

        const yearObj = yearList.find((y) => Number(y.asmaY_Id) === Number(asmayId));
        const staffObj = staffList.find((s) => Number(s.hrmE_Id) === Number(hrmeId));
        const courseObj = courseList.find((c) => Number(c.amcO_Id) === Number(amcoId));
        const branchObj = branchList.find((b) => Number(b.amB_Id) === Number(ambId));

        const chosenSubjects: IAttenLoginUserTempSubject[] = subjectList
            .filter((subj) => selectedSubjectIds.includes(Number(subj.ismS_Id)))
            .map((subj) => ({
                ISMS_Id: Number(subj.ismS_Id),
                ISMS_SubjectName: subj.ismS_SubjectName
            }));

        const chosenSemesters = semesterList.filter((sem) => selectedSemesterIds.includes(Number(sem.amsE_Id)));
        const chosenSections = sectionList.filter((sec) => selectedSectionIds.includes(Number(sec.acmS_Id)));

        setSelectedTemp((prev) => {
            const next = [...prev];
            for (const sem of chosenSemesters) {
                for (const sec of chosenSections) {
                    const existingIndex = next.findIndex(
                        (item) =>
                            Number(item.ASMAY_Id) === Number(asmayId) &&
                            Number(item.HRME_Id) === Number(hrmeId) &&
                            Number(item.AMCO_Id) === Number(amcoId) &&
                            Number(item.AMB_Id) === Number(ambId) &&
                            Number(item.AMSE_Id) === Number(sem.amsE_Id) &&
                            Number(item.ACMS_Id) === Number(sec.acmS_Id)
                    );

                    const nextEntry: IAttenLoginUserTempRow = {
                        ASMAY_Id: Number(asmayId),
                        ASMAY_Year: yearObj?.asmaY_Year ?? '',
                        HRME_Id: Number(hrmeId),
                        HRME_EmployeeFirstName: staffObj?.hrmE_EmployeeFirstName ?? '',
                        AMCO_Id: Number(amcoId),
                        AMCO_CourseName: courseObj?.amcO_CourseName ?? '',
                        AMB_Id: Number(ambId),
                        AMB_BranchName: branchObj?.amB_BranchName ?? '',
                        AMSE_Id: Number(sem.amsE_Id),
                        AMSE_SEMName: sem.amsE_SEMName,
                        ACMS_Id: Number(sec.acmS_Id),
                        ACMS_SectionName: sec.acmS_SectionName,
                        subjects: chosenSubjects
                    };

                    if (existingIndex >= 0) {
                        next[existingIndex] = {
                            ...next[existingIndex],
                            subjects: chosenSubjects
                        };
                    } else {
                        next.push(nextEntry);
                    }
                }
            }
            return next;
        });

        handleClearTemp(1);
    };

    const handleDeleteTemp = (_row: IAttenLoginUserTempRow, index: number) => {
        const nextTemp = selectedTemp.filter((_, i) => i !== index);
        setSelectedTemp(nextTemp);
        handleClearTemp(nextTemp.length);
    };

    const handleEditTemp = async (row: IAttenLoginUserTempRow) => {
        handleClearTemp(selectedTemp.length);

        const yearIdStr = String(row.ASMAY_Id);
        const staffIdStr = String(row.HRME_Id);
        const courseIdStr = String(row.AMCO_Id);
        const branchIdStr = String(row.AMB_Id);

        setAsmayId(yearIdStr);
        setHrmeId(staffIdStr);

        if (courseList.length === 0) {
            const courseRes = await coursesMutation.mutateAsync({ ASMAY_Id: Number(yearIdStr) });
            setCourseList(Array.isArray(courseRes?.courselist) ? courseRes.courselist : []);
        }
        setAmcoId(courseIdStr);

        await fetchBranches(yearIdStr, courseIdStr, true);
        setAmbId(branchIdStr);

        await fetchSemesters(yearIdStr, courseIdStr, branchIdStr, Number(row.AMSE_Id));

        setSelectedSectionIds([Number(row.ACMS_Id)]);
        setSelectedSubjectIds(row.subjects.map((s) => Number(s.ISMS_Id)));
    };

    const handleSaveData = async () => {
        if (selectedTemp.length === 0) {
            setSubmitted(true);
            return;
        }

        const payload = {
            ASMAY_Id: Number(asmayId),
            HRME_Id: Number(hrmeId),
            Details: selectedTemp.map((item) => ({
                AMCO_Id: Number(item.AMCO_Id),
                AMB_Id: Number(item.AMB_Id),
                AMSE_Id: Number(item.AMSE_Id),
                ACMS_Id: Number(item.ACMS_Id),
                ISMS_Ids: item.subjects.map((sub) => Number(sub.ISMS_Id))
            }))
        };

        const res = await saveMutation.mutateAsync(payload);
        const isSuccess = res?.returnval === true || (res?.returnval === undefined && res?.success === true);
        const isFailure = res?.returnval === false || (res?.returnval === undefined && res?.success === false);

        if (isSuccess) {
            Swal.fire({
                title: acaluId > 0 ? 'Record Updated Successfully' : 'Record Saved Successfully',
                icon: 'success'
            });
        } else if (isFailure) {
            Swal.fire({
                title: acaluId > 0 ? 'Failed To Update Record' : 'Failed To Save Record',
                icon: 'error'
            });
        } else {
            Swal.fire({
                title: res?.message || 'Something Went Wrong Please Contact Administrator',
                icon: 'error'
            });
        }

        if (Array.isArray(res?.saveddata)) {
            setGridData(res.saveddata);
        }
        handleClearAll();
    };

    const handleViewSubjects = async (row: IAttenLoginUserSavedRecord) => {
        setActivePopupRow(row);
        setIsPopupOpen(true);
        const res = await viewSubjectsMutation.mutateAsync(row as Record<string, unknown>);
        setPopupSubjects(Array.isArray(res?.subjectlist) ? res.subjectlist : []);
    };

    const handleEditSavedUser = async (user: IAttenLoginUserSavedRecord) => {
        const res = await viewSubjectsMutation.mutateAsync(user as Record<string, unknown>);
        const fetchedSubjects: IAttenLoginUserMappedSubject[] = Array.isArray(res?.subjectlist) ? res.subjectlist : [];

        setAcaluId(Number(user.acalU_Id || 0));
        setAsmayId(String(user.asmaY_Id));
        setHrmeId(String(user.hrmE_Id));
        await fetchCourses(String(user.asmaY_Id));

        const activeSubjects: IAttenLoginUserTempSubject[] = fetchedSubjects
            .filter((subj) => Boolean(subj.acalD_ActiveFlag))
            .map((subj) => ({
                ISMS_Id: Number(subj.ismS_Id ?? 0),
                ISMS_SubjectName: subj.ismS_SubjectName
            }));

        setSelectedTemp([
            {
                ASMAY_Id: Number(user.asmaY_Id),
                ASMAY_Year: user.asmaY_Year,
                HRME_Id: Number(user.hrmE_Id),
                HRME_EmployeeFirstName: user.hrmE_EmployeeFirstName,
                AMCO_Id: Number(user.amcO_Id),
                AMCO_CourseName: user.amcO_CourseName,
                AMB_Id: Number(user.amB_Id),
                AMB_BranchName: user.amB_BranchName,
                AMSE_Id: Number(user.amsE_Id),
                AMSE_SEMName: user.amsE_SEMName,
                ACMS_Id: Number(user.acmS_Id),
                ACMS_SectionName: user.acmS_SectionName,
                subjects: activeSubjects
            }
        ]);
    };

    const handleToggleSubjectStatus = async (subjectItem: IAttenLoginUserMappedSubject) => {
        const actionLabel = subjectItem.acalD_ActiveFlag ? 'Deactivate' : 'Activate';
        const confirmation = await Swal.fire({
            title: 'Are you sure?',
            text: `Do You Want To ${actionLabel} Record?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#DD6B55',
            confirmButtonText: `Yes, ${actionLabel} it`,
            cancelButtonText: 'Cancel'
        });

        if (confirmation.isConfirmed) {
            const res = await toggleSubjectMutation.mutateAsync(subjectItem as Record<string, unknown>);
            const isSuccess = res?.returnval === true || (res?.returnval === undefined && res?.success === true);
            if (isSuccess) {
                await Swal.fire({
                    title: `Record ${actionLabel}d Successfully!!!`,
                    icon: 'success'
                });
            } else {
                await Swal.fire({
                    title: `Record Not ${actionLabel}d Successfully!!!`,
                    icon: 'error'
                });
            }
            handleClearAll();
            if (activePopupRow) {
                const refreshed = await viewSubjectsMutation.mutateAsync(activePopupRow as Record<string, unknown>);
                setPopupSubjects(Array.isArray(refreshed?.subjectlist) ? refreshed.subjectlist : []);
            }
        } else {
            await Swal.fire({
                title: `Record ${actionLabel.slice(0, -1)}ion Cancelled!!!`,
                icon: 'info'
            });
        }
    };

    if (isInitialLoading) {
        return (
            <div className='flex min-h-[50vh] flex-col items-center justify-center space-y-3'>
                <Loader2 className='h-8 w-8 animate-spin text-primary' />
                <p className='text-muted-foreground text-sm'>Loading Attendance Login User Details...</p>
            </div>
        );
    }

    return (
        <div className='min-h-screen'>
            <div className='container mx-auto space-y-4 p-1'>
                <CollapsibleSection title='Attendance Login User' defaultOpen={true} variant='default' size='lg' className='shadow-lg'>
                    <div className='space-y-6'>
                        <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
                            {/* Left column: Academic Year, Staff Name, Course, Branch */}
                            <div className='space-y-4'>
                                <div className='flex flex-col gap-1.5'>
                                    <Label>
                                        Academic Year : <span className='text-red-500'>*</span>
                                    </Label>
                                    <Select value={asmayId} onValueChange={handleYearChange} disabled={selectedTemp.length > 0}>
                                        <SelectTrigger>
                                            <SelectValue placeholder='Select Academic Year' />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {yearList.map((year) => (
                                                <SelectItem key={year.asmaY_Id} value={String(year.asmaY_Id)}>
                                                    {year.asmaY_Year}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {submitted && !asmayId && <FormError>Please Select Academic Year</FormError>}
                                </div>

                                <div className='flex flex-col gap-1.5'>
                                    <Label>
                                        Staff Name : <span className='text-red-500'>*</span>
                                    </Label>
                                    <Select value={hrmeId} onValueChange={setHrmeId} disabled={selectedTemp.length > 0}>
                                        <SelectTrigger>
                                            <SelectValue placeholder='Select Staff Name' />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {staffList.map((staff) => (
                                                <SelectItem key={staff.hrmE_Id} value={String(staff.hrmE_Id)}>
                                                    {staff.hrmE_EmployeeFirstName}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {submitted && !hrmeId && <FormError>Please Select Staff Name</FormError>}
                                </div>

                                <div className='flex flex-col gap-1.5'>
                                    <Label>
                                        Course : <span className='text-red-500'>*</span>
                                    </Label>
                                    <Select
                                        value={amcoId}
                                        onValueChange={handleCourseChange}
                                        disabled={!asmayId || coursesMutation.isPending}>
                                        <SelectTrigger>
                                            <SelectValue placeholder={coursesMutation.isPending ? 'Loading...' : 'Select Course'} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {courseList.map((course) => (
                                                <SelectItem key={course.amcO_Id} value={String(course.amcO_Id)}>
                                                    {course.amcO_CourseName}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {submitted && !amcoId && <FormError>Please Select Course</FormError>}
                                </div>

                                <div className='flex flex-col gap-1.5'>
                                    <Label>
                                        Branch : <span className='text-red-500'>*</span>
                                    </Label>
                                    <Select
                                        value={ambId}
                                        onValueChange={handleBranchChange}
                                        disabled={!amcoId || branchesMutation.isPending}>
                                        <SelectTrigger>
                                            <SelectValue placeholder={branchesMutation.isPending ? 'Loading...' : 'Select Branch'} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {branchList.map((branch) => (
                                                <SelectItem key={branch.amB_Id} value={String(branch.amB_Id)}>
                                                    {branch.amB_BranchName}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {submitted && !ambId && <FormError>Please Select Branch</FormError>}
                                </div>
                            </div>

                            {/* Right column: Section Multi-select */}
                            <div>
                                <SearchableCheckboxList
                                    label='Section :'
                                    idPrefix='sec'
                                    items={sectionOptions}
                                    selectedIds={selectedSectionIds}
                                    onToggleItem={(id, checked) => handleToggleItem(setSelectedSectionIds, id, checked)}
                                    onToggleAll={(checked) =>
                                        setSelectedSectionIds(checked ? sectionOptions.map((item) => item.id) : [])
                                    }
                                    searchValue={sectionSearch}
                                    onSearchChange={setSectionSearch}
                                    emptyMessage='No sections available'
                                    errorMessage={submitted && selectedSectionIds.length === 0 ? 'Please Select Atleast Section' : undefined}
                                />
                            </div>
                        </div>

                        {/* Second Row: Semester & Subject Multi-selects */}
                        <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
                            <SearchableCheckboxList
                                label='Semester :'
                                idPrefix='sem'
                                items={semesterOptions}
                                selectedIds={selectedSemesterIds}
                                onToggleItem={(id, checked) => handleToggleItem(setSelectedSemesterIds, id, checked)}
                                onToggleAll={(checked) =>
                                    setSelectedSemesterIds(checked ? semesterOptions.map((item) => item.id) : [])
                                }
                                searchValue={semesterSearch}
                                onSearchChange={setSemesterSearch}
                                isLoading={semestersMutation.isPending}
                                emptyMessage={ambId ? 'No semesters available' : 'Select Branch to load semesters'}
                                errorMessage={submitted && selectedSemesterIds.length === 0 ? 'Please Select Atleast Semester' : undefined}
                            />

                            <SearchableCheckboxList
                                label='Subject :'
                                idPrefix='subj'
                                items={subjectOptions}
                                selectedIds={selectedSubjectIds}
                                onToggleItem={(id, checked) => handleToggleItem(setSelectedSubjectIds, id, checked)}
                                onToggleAll={(checked) =>
                                    setSelectedSubjectIds(checked ? subjectOptions.map((item) => item.id) : [])
                                }
                                searchValue={subjectSearch}
                                onSearchChange={setSubjectSearch}
                                emptyMessage='No subjects available'
                                errorMessage={submitted && selectedSubjectIds.length === 0 ? 'Please Select Atleast Subject' : undefined}
                            />
                        </div>

                        {/* ADD / Clear Buttons */}
                        <div className='flex justify-center gap-3'>
                            <Button type='button' onClick={handleAddTemp} className='min-w-[110px]'>
                                <Plus className='mr-2 h-4 w-4' />
                                ADD
                            </Button>
                            <Button type='button' variant='destructive' onClick={() => handleClearTemp()} className='min-w-[110px]'>
                                <X className='mr-2 h-4 w-4' />
                                Clear
                            </Button>
                        </div>

                        {/* Staging Details Table + Save/Cancel */}
                        <StagingDetailsTable
                            rows={selectedTemp}
                            onEdit={handleEditTemp}
                            onDelete={handleDeleteTemp}
                            onSave={handleSaveData}
                            onCancel={handleClearAll}
                            isSaving={saveMutation.isPending}
                        />
                    </div>
                </CollapsibleSection>

                {/* Saved Records Grid */}
                <SavedRecordsTable
                    data={gridData}
                    onViewSubjects={handleViewSubjects}
                    onEditUser={handleEditSavedUser}
                    isEditingRow={viewSubjectsMutation.isPending}
                />

                {/* Mapped Subjects Modal */}
                <MappedSubjectsDialog
                    open={isPopupOpen}
                    onOpenChange={setIsPopupOpen}
                    subjects={popupSubjects}
                    isLoading={viewSubjectsMutation.isPending}
                    isToggling={toggleSubjectMutation.isPending}
                    onToggleStatus={handleToggleSubjectStatus}
                />
            </div>
        </div>
    );
}
