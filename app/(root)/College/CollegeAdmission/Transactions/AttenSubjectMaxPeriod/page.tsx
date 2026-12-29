'use client';

import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/extension/field';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
    useAttenSubjectMaxPeriodBranches,
    useAttenSubjectMaxPeriodCourses,
    useAttenSubjectMaxPeriodInitialData,
    useAttenSubjectMaxPeriodModalDetails,
    useAttenSubjectMaxPeriodSemesters,
    useAttenSubjectMaxPeriodSubjects,
    useSaveAttenSubjectMaxPeriod,
    useToggleAttenSubjectMaxPeriodStatus
} from '@/hooks/college/useAttenSubjectMaxPeriod';
import type {
    IAttenSubjectMaxPeriodBranch,
    IAttenSubjectMaxPeriodCourse,
    IAttenSubjectMaxPeriodModalItem,
    IAttenSubjectMaxPeriodRecord,
    IAttenSubjectMaxPeriodSavedSubject,
    IAttenSubjectMaxPeriodSection,
    IAttenSubjectMaxPeriodSemester,
    IAttenSubjectMaxPeriodSubject,
    IAttenSubjectMaxPeriodYear
} from '@/types/college/transactions';
import { Loader2, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Swal from 'sweetalert2';
import { MaxPeriodDetailsDialog } from './_components/max-period-details-dialog';
import { MaxPeriodListTable } from './_components/max-period-list-table';
import { SubjectMaxPeriodTable } from './_components/subject-max-period-table';

export default function AttenSubjectMaxPeriodPage() {
    const { data: initialData, isLoading: isInitialLoading, refetchAll } = useAttenSubjectMaxPeriodInitialData();
    const coursesMutation = useAttenSubjectMaxPeriodCourses();
    const branchesMutation = useAttenSubjectMaxPeriodBranches();
    const semestersMutation = useAttenSubjectMaxPeriodSemesters();
    const subjectsMutation = useAttenSubjectMaxPeriodSubjects();
    const saveMutation = useSaveAttenSubjectMaxPeriod();
    const modalDetailsMutation = useAttenSubjectMaxPeriodModalDetails();
    const toggleStatusMutation = useToggleAttenSubjectMaxPeriodStatus();

    // Master & grid lists
    const [yearList, setYearList] = useState<IAttenSubjectMaxPeriodYear[]>([]);
    const [sectionList, setSectionList] = useState<IAttenSubjectMaxPeriodSection[]>([]);
    const [allDetails, setAllDetails] = useState<IAttenSubjectMaxPeriodRecord[]>([]);

    // Cascading lists
    const [courseList, setCourseList] = useState<IAttenSubjectMaxPeriodCourse[]>([]);
    const [branchList, setBranchList] = useState<IAttenSubjectMaxPeriodBranch[]>([]);
    const [semesterList, setSemesterList] = useState<IAttenSubjectMaxPeriodSemester[]>([]);

    // Selected dropdown IDs
    const [asmayId, setAsmayId] = useState<string>('');
    const [amcoId, setAmcoId] = useState<string>('');
    const [ambId, setAmbId] = useState<string>('');
    const [amseId, setAmseId] = useState<string>('');
    const [acmsId, setAcmsId] = useState<string>('');

    // Subject search results & saved references
    const [subjectList, setSubjectList] = useState<IAttenSubjectMaxPeriodSubject[]>([]);
    const [savedData, setSavedData] = useState<IAttenSubjectMaxPeriodSavedSubject[]>([]);
    const [submitted, setSubmitted] = useState(false);

    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalItems, setModalItems] = useState<IAttenSubjectMaxPeriodModalItem[]>([]);
    const [activeModalRow, setActiveModalRow] = useState<IAttenSubjectMaxPeriodRecord | null>(null);

    const hasAppliedInitialDefaultsRef = useRef(false);

    const fetchCourses = async (yearIdStr: string) => {
        setSubjectList([]);
        if (!yearIdStr) {
            setCourseList([]);
            setAmcoId('');
            setBranchList([]);
            setAmbId('');
            setSemesterList([]);
            setAmseId('');
            return;
        }
        const res = await coursesMutation.mutateAsync({ ASMAY_Id: Number(yearIdStr) });
        const list: IAttenSubjectMaxPeriodCourse[] = Array.isArray(res?.courselist) ? res.courselist : [];
        setCourseList(list);
        setAmcoId('');
        setBranchList([]);
        setAmbId('');
        setSemesterList([]);
        setAmseId('');
    };

    const fetchBranches = async (yearIdStr: string, courseIdStr: string) => {
        setSubjectList([]);
        if (!courseIdStr) {
            setBranchList([]);
            setAmbId('');
            setSemesterList([]);
            setAmseId('');
            return;
        }
        const res = await branchesMutation.mutateAsync({
            ASMAY_Id: Number(yearIdStr),
            AMCO_Id: Number(courseIdStr)
        });
        const list: IAttenSubjectMaxPeriodBranch[] = Array.isArray(res?.branchlist) ? res.branchlist : [];
        setBranchList(list);
        setAmbId('');
        setSemesterList([]);
        setAmseId('');
    };

    const fetchSemesters = async (yearIdStr: string, courseIdStr: string, branchIdStr: string) => {
        setSubjectList([]);
        if (!branchIdStr) {
            setSemesterList([]);
            setAmseId('');
            return;
        }
        const res = await semestersMutation.mutateAsync({
            ASMAY_Id: Number(yearIdStr),
            AMCO_Id: Number(courseIdStr),
            AMB_Id: Number(branchIdStr)
        });
        const list: IAttenSubjectMaxPeriodSemester[] = Array.isArray(res?.semisterlist) ? res.semisterlist : [];
        setSemesterList(list);
        setAmseId('');
    };

    // Initial load binding (BindData)
    useEffect(() => {
        if (!initialData) return;

        const years: IAttenSubjectMaxPeriodYear[] = Array.isArray(initialData.yearlist) ? initialData.yearlist : [];
        const sections: IAttenSubjectMaxPeriodSection[] = Array.isArray(initialData.sectionlist) ? initialData.sectionlist : [];
        const details: IAttenSubjectMaxPeriodRecord[] = Array.isArray(initialData.alldetails) ? initialData.alldetails : [];

        setYearList(years);
        setSectionList(sections);
        setAllDetails(details);

        if (!hasAppliedInitialDefaultsRef.current) {
            hasAppliedInitialDefaultsRef.current = true;
            setSubjectList([]);

            if (initialData.success !== false && details.length === 0) {
                Swal.fire({
                    title: 'No Records Found',
                    icon: 'info'
                });
            }

            const defaultYear = years.find((y) => y.Selected || y.selected);
            const defaultSection = sections.find((s) => s.Selected || s.selected);
            if (defaultYear) {
                const yearIdStr = String(defaultYear.asmaY_Id);
                setAsmayId(yearIdStr);
                fetchCourses(yearIdStr);
            }
            if (defaultSection) {
                setAcmsId(String(defaultSection.acmS_Id));
            }
        }
    }, [initialData]);

    const handleYearChange = (val: string) => {
        setAsmayId(val);
        fetchCourses(val);
    };

    const handleCourseChange = (val: string) => {
        setAmcoId(val);
        fetchBranches(asmayId, val);
    };

    const handleBranchChange = (val: string) => {
        setAmbId(val);
        fetchSemesters(asmayId, amcoId, val);
    };

    const handleSemesterChange = (val: string) => {
        setAmseId(val);
        setSubjectList([]);
    };

    const handleSectionChange = (val: string) => {
        setAcmsId(val);
        setSubjectList([]);
    };

    const isFilterValid = Boolean(asmayId) && Boolean(amcoId) && Boolean(ambId) && Boolean(amseId) && Boolean(acmsId);

    // Search -> get_subjects
    const handleGetSubjects = async () => {
        setSubjectList([]);
        if (!isFilterValid) {
            setSubmitted(true);
            return;
        }

        const res = await subjectsMutation.mutateAsync({
            ASMAY_Id: Number(asmayId),
            AMCO_Id: Number(amcoId),
            AMB_Id: Number(ambId),
            AMSE_Id: Number(amseId),
            ACMS_Id: Number(acmsId)
        });

        const rawSubjects = Array.isArray(res?.subjectlist) ? res.subjectlist : [];
        const rawSaved: IAttenSubjectMaxPeriodSavedSubject[] = Array.isArray(res?.saveddata) ? res.saveddata : [];

        const mappedSubjects: IAttenSubjectMaxPeriodSubject[] = rawSubjects.map(
            (subj: { ismS_Id: number; ismS_SubjectName: string; amsT_Id?: number }) => {
                const existing = rawSaved.find((s) => Number(s.ismS_Id) === Number(subj.ismS_Id));
                return {
                    ismS_Id: Number(subj.ismS_Id),
                    ismS_SubjectName: subj.ismS_SubjectName ?? '',
                    amsT_Id: subj.amsT_Id,
                    selected: Boolean(existing),
                    ACASMP_MaxPeriod: existing?.acasmP_MaxPeriod != null ? String(existing.acasmP_MaxPeriod) : ''
                };
            }
        );

        setSubjectList(mappedSubjects);
        setSavedData(rawSaved);
        setSubmitted(false);
    };

    const handleToggleAllSubjects = (checked: boolean) => {
        setSubjectList((prev) => prev.map((subj) => ({ ...subj, selected: checked })));
    };

    const handleToggleSubjectRow = (ismSId: number, checked: boolean) => {
        setSubjectList((prev) => prev.map((subj) => (subj.ismS_Id === ismSId ? { ...subj, selected: checked } : subj)));
    };

    const handleMaxPeriodChange = (ismSId: number, value: string) => {
        setSubjectList((prev) => prev.map((subj) => (subj.ismS_Id === ismSId ? { ...subj, ACASMP_MaxPeriod: value } : subj)));
    };

    const handleClear = () => {
        setAsmayId('');
        setCourseList([]);
        setBranchList([]);
        setSemesterList([]);
        setAmcoId('');
        setAmbId('');
        setAmseId('');
        setAcmsId('');
        setSubjectList([]);
        setSavedData([]);
        setSubmitted(false);
    };

    // Save -> savedata
    const handleSaveData = async () => {
        setSubmitted(true);
        if (!isFilterValid) {
            return;
        }

        const checkedSubjects = subjectList.filter((subj) => subj.selected);
        if (checkedSubjects.length === 0) {
            await Swal.fire({
                title: 'Select Atleast Subject To Save Data!!!',
                icon: 'warning'
            });
            return;
        }

        const hasEmptyMaxPeriod = checkedSubjects.some((subj) => !String(subj.ACASMP_MaxPeriod ?? '').trim());
        if (hasEmptyMaxPeriod) {
            return;
        }

        const payload = {
            ASMAY_Id: Number(asmayId),
            AMCO_Id: Number(amcoId),
            AMB_Id: Number(ambId),
            AMSE_Id: Number(amseId),
            ACMS_Id: Number(acmsId),
            sub_data: checkedSubjects.map((subj) => ({
                ISMS_Id: Number(subj.ismS_Id),
                ACASMP_MaxPeriod: Number(subj.ACASMP_MaxPeriod)
            }))
        };

        const res = await saveMutation.mutateAsync(payload);
        const isUpdate = savedData.length > 0;
        const isSuccess = res?.returnval === true || (res?.returnval === undefined && res?.success === true);
        const isFailure = res?.returnval === false || (res?.returnval === undefined && res?.success === false);

        if (isSuccess) {
            await Swal.fire({
                title: isUpdate ? 'Record Updated Successfully' : 'Record Saved Successfully',
                icon: 'success'
            });
        } else if (isFailure) {
            await Swal.fire({
                title: isUpdate ? 'Failed To Update Record' : 'Failed To Save Record',
                icon: 'error'
            });
        } else {
            await Swal.fire({
                title: res?.message || 'Something Went Wrong Please Contact Administrator',
                icon: 'error'
            });
        }

        handleClear();
    };

    // Eye button -> showmodaldetails
    const handleViewModalDetails = async (user: IAttenSubjectMaxPeriodRecord) => {
        setActiveModalRow(user);
        setIsModalOpen(true);
        const res = await modalDetailsMutation.mutateAsync(user as Record<string, unknown>);
        setModalItems(Array.isArray(res?.alldetailsshow) ? res.alldetailsshow : []);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setActiveModalRow(null);
        setModalItems([]);
        refetchAll();
    };

    // Activate / Deactivate in modal -> deactivesem
    const handleToggleModalStatus = async (usersem: IAttenSubjectMaxPeriodModalItem) => {
        const actionLabel = usersem.acasmP_ActiveFlag ? 'Deactivate' : 'Activate';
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
            const res = await toggleStatusMutation.mutateAsync(usersem as Record<string, unknown>);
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
            if (activeModalRow) {
                const refreshed = await modalDetailsMutation.mutateAsync(activeModalRow as Record<string, unknown>);
                setModalItems(Array.isArray(refreshed?.alldetailsshow) ? refreshed.alldetailsshow : []);
            }
        } else {
            await Swal.fire({
                title: 'Record Cancelled',
                icon: 'info'
            });
        }
    };

    if (isInitialLoading) {
        return (
            <div className='flex min-h-[50vh] flex-col items-center justify-center space-y-3'>
                <Loader2 className='h-8 w-8 animate-spin text-primary' />
                <p className='text-muted-foreground text-sm'>Loading Attendance Subject Max-Period Details...</p>
            </div>
        );
    }

    return (
        <div className='min-h-screen'>
            <div className='container mx-auto space-y-4 p-1'>
                <CollapsibleSection title='Attendance Subject Max-Period' defaultOpen={true} variant='default' size='lg' className='shadow-lg'>
                    <div className='space-y-6'>
                        <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                            {/* Academic Year */}
                            <div className='flex flex-col gap-1.5'>
                                <Label>
                                    Academic Year : <span className='text-red-500'>*</span>
                                </Label>
                                <Select value={asmayId} onValueChange={handleYearChange}>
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
                                {submitted && !asmayId && <FormError>Select Academic Year</FormError>}
                            </div>

                            {/* Course */}
                            <div className='flex flex-col gap-1.5'>
                                <Label>
                                    Course : <span className='text-red-500'>*</span>
                                </Label>
                                <Select value={amcoId} onValueChange={handleCourseChange} disabled={!asmayId || coursesMutation.isPending}>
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
                                {submitted && !amcoId && <FormError>Select Course</FormError>}
                            </div>

                            {/* Branch */}
                            <div className='flex flex-col gap-1.5'>
                                <Label>
                                    Branch : <span className='text-red-500'>*</span>
                                </Label>
                                <Select value={ambId} onValueChange={handleBranchChange} disabled={!amcoId || branchesMutation.isPending}>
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
                                {submitted && !ambId && <FormError>Select Branch</FormError>}
                            </div>

                            {/* Semester */}
                            <div className='flex flex-col gap-1.5'>
                                <Label>
                                    Semester : <span className='text-red-500'>*</span>
                                </Label>
                                <Select value={amseId} onValueChange={handleSemesterChange} disabled={!ambId || semestersMutation.isPending}>
                                    <SelectTrigger>
                                        <SelectValue placeholder={semestersMutation.isPending ? 'Loading...' : 'Select Semester'} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {semesterList.map((semi) => (
                                            <SelectItem key={semi.amsE_Id} value={String(semi.amsE_Id)}>
                                                {semi.amsE_SEMName}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {submitted && !amseId && <FormError>Select Semester</FormError>}
                            </div>

                            {/* Section */}
                            <div className='flex flex-col gap-1.5'>
                                <Label>
                                    Section : <span className='text-red-500'>*</span>
                                </Label>
                                <Select value={acmsId} onValueChange={handleSectionChange}>
                                    <SelectTrigger>
                                        <SelectValue placeholder='Select Section' />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {sectionList.map((sect) => (
                                            <SelectItem key={sect.acmS_Id} value={String(sect.acmS_Id)}>
                                                {sect.acmS_SectionName}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {submitted && !acmsId && <FormError>Select Section</FormError>}
                            </div>
                        </div>

                        {/* Search & Cancel Buttons */}
                        <div className='flex justify-center gap-3'>
                            <Button
                                type='button'
                                onClick={handleGetSubjects}
                                disabled={subjectsMutation.isPending}
                                className='min-w-[110px]'>
                                {subjectsMutation.isPending ? (
                                    <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                                ) : (
                                    <Search className='mr-2 h-4 w-4' />
                                )}
                                Search
                            </Button>
                            {subjectList.length === 0 && (
                                <Button type='button' variant='destructive' onClick={handleClear} className='min-w-[110px]'>
                                    <X className='mr-2 h-4 w-4' />
                                    Cancel
                                </Button>
                            )}
                        </div>

                        {/* Subject Max-Period Editable Table + Save/Cancel */}
                        <SubjectMaxPeriodTable
                            subjects={subjectList}
                            submitted={submitted}
                            isSaving={saveMutation.isPending}
                            onToggleAll={handleToggleAllSubjects}
                            onToggleRow={handleToggleSubjectRow}
                            onMaxPeriodChange={handleMaxPeriodChange}
                            onSave={handleSaveData}
                            onCancel={handleClear}
                        />
                    </div>
                </CollapsibleSection>

                {/* Attendance Subject Max-Period List Grid */}
                <MaxPeriodListTable data={allDetails} onViewDetails={handleViewModalDetails} />

                {/* Modal */}
                <MaxPeriodDetailsDialog
                    open={isModalOpen}
                    onClose={handleCloseModal}
                    items={modalItems}
                    isLoading={modalDetailsMutation.isPending}
                    isToggling={toggleStatusMutation.isPending}
                    onToggleStatus={handleToggleModalStatus}
                />
            </div>
        </div>
    );
}
