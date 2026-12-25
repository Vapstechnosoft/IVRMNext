'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
    useBatchwiseInitialData,
    useGetBatchNameList,
    useGetBatchwiseStdList,
    useGetBatchwiseStudents,
    useSaveBatchwiseStudentMapping
} from '@/hooks/admission/preadmission/useBatchwiseStudentMapping';
import { cn } from '@/lib/utils';
import type {
    IBatchwiseBatchOption,
    IBatchwiseClassOption,
    IBatchwiseMappedStudent,
    IBatchwiseSectionOption,
    IBatchwiseStudent,
    IBatchwiseStudentRef,
    IBatchwiseSubjectOption,
    IBatchwiseYearOption
} from '@/types/admission/preadmission/batchwise_student_mapping';
import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Loader2,
    Save,
    Search,
    X
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

type SortDirection = 'asc' | 'desc';

const MAX_VISIBLE_PAGES = 5;
const DEFAULT_PAGE_SIZE = 10;

function unwrapPayload<T = any>(response: any): T {
    if (!response) return {} as T;
    if (response?.data && typeof response.data === 'object' && !Array.isArray(response.data)) {
        if (response.data?.data && typeof response.data.data === 'object' && !Array.isArray(response.data.data)) {
            return response.data.data as T;
        }
        return response.data as T;
    }
    return response as T;
}

function toArray<T>(value: unknown): T[] {
    if (Array.isArray(value)) return value as T[];
    if (value && typeof value === 'object' && '$values' in value && Array.isArray((value as { $values?: unknown[] }).$values)) {
        return (value as { $values: T[] }).$values;
    }
    return [];
}

function buildFullName(item: IBatchwiseMappedStudent): string {
    const parts: string[] = [];
    if (item.amsT_FirstName) parts.push(String(item.amsT_FirstName));
    if (item.amsT_MiddleName !== null && item.amsT_MiddleName !== undefined && String(item.amsT_MiddleName).trim() !== '') {
        parts.push(String(item.amsT_MiddleName));
    }
    if (item.amsT_LastName !== null && item.amsT_LastName !== undefined && String(item.amsT_LastName).trim() !== '') {
        parts.push(String(item.amsT_LastName));
    }
    return parts.join(' ').replace(/ {2,}/g, ' ').trim();
}

function compareValues(a: unknown, b: unknown, direction: SortDirection): number {
    const multiplier = direction === 'asc' ? 1 : -1;
    if (a === b) return 0;
    if (a === null || a === undefined) return 1 * multiplier;
    if (b === null || b === undefined) return -1 * multiplier;
    if (typeof a === 'number' && typeof b === 'number') {
        return (a - b) * multiplier;
    }
    const numA = Number(a);
    const numB = Number(b);
    if (!Number.isNaN(numA) && !Number.isNaN(numB) && String(a).trim() !== '' && String(b).trim() !== '') {
        return (numA - numB) * multiplier;
    }
    return String(a).toLowerCase().localeCompare(String(b).toLowerCase()) * multiplier;
}

function getVisiblePageNumbers(currentPage: number, totalPages: number): number[] {
    if (totalPages <= MAX_VISIBLE_PAGES) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
    }
    let start = Math.max(1, currentPage - Math.floor(MAX_VISIBLE_PAGES / 2));
    const end = Math.min(totalPages, start + MAX_VISIBLE_PAGES - 1);
    if (end - start + 1 < MAX_VISIBLE_PAGES) {
        start = Math.max(1, end - MAX_VISIBLE_PAGES + 1);
    }
    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

interface SortHeaderProps {
    label: string;
    field: string;
    activeField: string;
    direction: SortDirection;
    onSort: (field: string) => void;
    className?: string;
}

function SortHeader({ label, field, activeField, direction, onSort, className }: SortHeaderProps) {
    const isActive = activeField === field;
    return (
        <button
            type='button'
            onClick={() => onSort(field)}
            className={cn(
                'inline-flex items-center gap-1.5 font-bold text-[11px] text-inherit uppercase tracking-widest transition-colors hover:text-orange-600 dark:hover:text-orange-400',
                className
            )}>
            <span>{label}</span>
            {isActive ? (
                direction === 'asc' ? (
                    <ArrowUp className='h-3.5 w-3.5 text-orange-600 dark:text-orange-400' />
                ) : (
                    <ArrowDown className='h-3.5 w-3.5 text-orange-600 dark:text-orange-400' />
                )
            ) : (
                <ArrowUpDown className='h-3.5 w-3.5 opacity-40' />
            )}
        </button>
    );
}

interface PaginationBarProps {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    onPageChange: (page: number) => void;
}

function PaginationBar({ currentPage, totalPages, totalItems, itemsPerPage, onPageChange }: PaginationBarProps) {
    if (totalItems === 0 || totalPages <= 1) return null;

    const pages = getVisiblePageNumbers(currentPage, totalPages);
    const startItem = (currentPage - 1) * itemsPerPage + 1;
    const endItem = Math.min(currentPage * itemsPerPage, totalItems);

    return (
        <div className='mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row'>
            <div className='pagination-info'>
                Showing <span className='pagination-number'>{startItem}</span> to <span className='pagination-number'>{endItem}</span> of{' '}
                <span className='pagination-number'>{totalItems}</span> entries
            </div>
            <div className='pagination-bar'>
                <button
                    type='button'
                    onClick={() => onPageChange(1)}
                    disabled={currentPage <= 1}
                    aria-label='First page'
                    className='pagination-item disabled:pointer-events-none disabled:opacity-40'>
                    <ChevronsLeft className='h-4 w-4' />
                </button>
                <button
                    type='button'
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={currentPage <= 1}
                    aria-label='Previous page'
                    className='pagination-item disabled:pointer-events-none disabled:opacity-40'>
                    <ChevronLeft className='h-4 w-4' />
                </button>
                {pages.map((page) => (
                    <button
                        key={page}
                        type='button'
                        onClick={() => onPageChange(page)}
                        className={cn('pagination-item', page === currentPage && 'pagination-item-active')}>
                        {page}
                    </button>
                ))}
                <button
                    type='button'
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={currentPage >= totalPages}
                    aria-label='Next page'
                    className='pagination-item disabled:pointer-events-none disabled:opacity-40'>
                    <ChevronRight className='h-4 w-4' />
                </button>
                <button
                    type='button'
                    onClick={() => onPageChange(totalPages)}
                    disabled={currentPage >= totalPages}
                    aria-label='Last page'
                    className='pagination-item disabled:pointer-events-none disabled:opacity-40'>
                    <ChevronsRight className='h-4 w-4' />
                </button>
            </div>
        </div>
    );
}

export default function BatchwiseStudentMappingPage() {
    // Initial data query (GetstudentdetailsbyYearandInstitute1/2)
    const { data: initialResponse, isLoading: isInitialLoading, refetchAll } = useBatchwiseInitialData(2);

    // Mutations
    const getStudentsMutation = useGetBatchwiseStudents();
    const getBatchNameMutation = useGetBatchNameList();
    const getBatchwiseStdListMutation = useGetBatchwiseStdList();
    const saveMutation = useSaveBatchwiseStudentMapping();

    // Dropdown lists
    const [yearList, setYearList] = useState<IBatchwiseYearOption[]>([]);
    const [classList, setClassList] = useState<IBatchwiseClassOption[]>([]);
    const [sectionList, setSectionList] = useState<IBatchwiseSectionOption[]>([]);
    const [subjectList, setSubjectList] = useState<IBatchwiseSubjectOption[]>([]);
    const [batchList, setBatchList] = useState<IBatchwiseBatchOption[]>([]);

    // Form state matching legacy controller
    const [type12, setType12] = useState<'1' | '2'>('1');
    const [amayId, setAmayId] = useState<string>('');
    const [amclId, setAmclId] = useState<string>('');
    const [amsId, setAmsId] = useState<string>('');
    const [ismsId, setIsmsId] = useState<string>('');
    const [batchName, setBatchName] = useState<string>('');
    const [asasbId1, setAsasbId1] = useState<string>('');
    const [asasbId, setAsasbId] = useState<number>(0);

    // Flags
    const [studListVisible, setStudListVisible] = useState<boolean>(false);
    const [adtableBwsl, setAdtableBwsl] = useState<boolean>(false);
    const [editButtonFlag, setEditButtonFlag] = useState<boolean>(false);
    const [editRecord, setEditRecord] = useState<boolean>(false);
    const [submitted, setSubmitted] = useState<boolean>(false);

    // Student list (upper grid)
    const [studentList, setStudentList] = useState<IBatchwiseStudent[]>([]);
    const [editedStudentList, setEditedStudentList] = useState<IBatchwiseMappedStudent[]>([]);
    const [searchUpperGrid, setSearchUpperGrid] = useState<string>('');
    const [sortFieldUp, setSortFieldUp] = useState<string>('');
    const [sortDirectionUp, setSortDirectionUp] = useState<SortDirection>('asc');
    const [currentPageUp, setCurrentPageUp] = useState<number>(1);
    const [itemsPerPageUp] = useState<number>(DEFAULT_PAGE_SIZE);

    // Mapped batch list (lower grid)
    const [subjectBatchList, setSubjectBatchList] = useState<IBatchwiseMappedStudent[]>([]);
    const [presentCountGrid, setPresentCountGrid] = useState<number>(0);
    const [searchValue, setSearchValue] = useState<string>('');
    const [sortFieldDown, setSortFieldDown] = useState<string>('');
    const [sortDirectionDown, setSortDirectionDown] = useState<SortDirection>('asc');
    const [currentPageDown, setCurrentPageDown] = useState<number>(1);
    const [itemsPerPageDown, setItemsPerPageDown] = useState<number>(DEFAULT_PAGE_SIZE);

    // Read pagination setting from localStorage (matching legacy ivrmgeneralconfiglist)
    useEffect(() => {
        try {
            const rawConfig = localStorage.getItem('ivrmgeneralconfiglist');
            if (rawConfig) {
                const parsed = JSON.parse(rawConfig);
                if (Array.isArray(parsed) && parsed.length > 0 && Number(parsed[0]?.ivrmgC_PagePagination) > 0) {
                    setItemsPerPageDown(Number(parsed[0].ivrmgC_PagePagination));
                }
            }
        } catch {
            // Keep default page size if localStorage config is unavailable
        }
    }, []);

    // Populate dropdowns and lower grid from initial response
    useEffect(() => {
        if (!initialResponse) return;

        const payload = unwrapPayload<Record<string, unknown>>(initialResponse);
        const years = toArray<IBatchwiseYearOption>(payload.yearList);
        const classes = toArray<IBatchwiseClassOption>(payload.classList);
        const sections = toArray<IBatchwiseSectionOption>(payload.sectionList);
        const subjects = toArray<IBatchwiseSubjectOption>(payload.subjectList);
        const batches = toArray<IBatchwiseBatchOption>(payload.batchList);
        const mapped = toArray<IBatchwiseMappedStudent>(payload.subjectBatchList);
        const batchCount = Number(payload.batchcount ?? mapped.length);

        setYearList(years);
        setClassList(classes);
        setSectionList(sections);
        setSubjectList(subjects);
        setBatchList(batches);

        if (batchCount > 0 && mapped.length > 0) {
            const enriched = mapped.map((item) => {
                const fullname = buildFullName(item);
                return {
                    ...item,
                    fullname,
                    namme: fullname.length > 0 ? fullname.replace(/ {2,}/g, ' ') : String(item.namme ?? '')
                };
            });
            setSubjectBatchList(enriched);
            setPresentCountGrid(enriched.length);
            setAdtableBwsl(true);
        } else {
            setSubjectBatchList([]);
            setPresentCountGrid(0);
            setAdtableBwsl(false);
        }
    }, [initialResponse]);

    // Derived selection state for upper grid
    const selectedStudents = useMemo(() => studentList.filter((student) => Boolean(student.Selected)), [studentList]);
    const selectedAll = useMemo(() => studentList.length > 0 && studentList.every((student) => Boolean(student.Selected)), [studentList]);

    // Filtered & sorted upper grid
    const filteredUpperStudents = useMemo(() => {
        const query = searchUpperGrid.trim().toLowerCase();
        const filtered = query
            ? studentList.filter((student) => {
                  const searchable = [student.studentname, student.amsT_AdmNo, student.amsT_RegistrationNo, student.amsT_FirstName];
                  return searchable.some((val) => val !== null && val !== undefined && String(val).toLowerCase().includes(query));
              })
            : [...studentList];

        if (!sortFieldUp) return filtered;

        return [...filtered].sort((a, b) => {
            const valA = sortFieldUp === 'amsT_FirstName' ? (a.amsT_FirstName ?? a.studentname) : a[sortFieldUp];
            const valB = sortFieldUp === 'amsT_FirstName' ? (b.amsT_FirstName ?? b.studentname) : b[sortFieldUp];
            return compareValues(valA, valB, sortDirectionUp);
        });
    }, [studentList, searchUpperGrid, sortFieldUp, sortDirectionUp]);

    const totalPagesUp = Math.max(1, Math.ceil(filteredUpperStudents.length / itemsPerPageUp));
    const paginatedUpperStudents = useMemo(() => {
        const start = (currentPageUp - 1) * itemsPerPageUp;
        return filteredUpperStudents.slice(start, start + itemsPerPageUp);
    }, [filteredUpperStudents, currentPageUp, itemsPerPageUp]);

    // Filtered & sorted lower grid (matching legacy filterValue across 7 columns)
    const filteredMappedList = useMemo(() => {
        const query = searchValue.trim().toLowerCase();
        const filtered = query
            ? subjectBatchList.filter((obj) => {
                  return (
                      String(obj.namme ?? '')
                          .toLowerCase()
                          .includes(query) ||
                      String(obj.asmaY_Year ?? '')
                          .toLowerCase()
                          .includes(query) ||
                      String(obj.asmcL_ClassName ?? '')
                          .toLowerCase()
                          .includes(query) ||
                      String(obj.asmC_SectionName ?? '')
                          .toLowerCase()
                          .includes(query) ||
                      String(obj.amsU_Name ?? '')
                          .toLowerCase()
                          .includes(query) ||
                      String(obj.asasB_BatchName ?? '')
                          .toLowerCase()
                          .includes(query) ||
                      String(obj.asasB_StudentStrenth ?? '')
                          .toLowerCase()
                          .includes(query)
                  );
              })
            : [...subjectBatchList];

        if (!sortFieldDown) return filtered;

        return [...filtered].sort((a, b) => {
            const valA = sortFieldDown === 'amsT_FirstName' ? (a.amsT_FirstName ?? a.namme) : a[sortFieldDown];
            const valB = sortFieldDown === 'amsT_FirstName' ? (b.amsT_FirstName ?? b.namme) : b[sortFieldDown];
            return compareValues(valA, valB, sortDirectionDown);
        });
    }, [subjectBatchList, searchValue, sortFieldDown, sortDirectionDown]);

    const totalPagesDown = Math.max(1, Math.ceil(filteredMappedList.length / itemsPerPageDown));
    const paginatedMappedList = useMemo(() => {
        const start = (currentPageDown - 1) * itemsPerPageDown;
        return filteredMappedList.slice(start, start + itemsPerPageDown);
    }, [filteredMappedList, currentPageDown, itemsPerPageDown]);

    // Sort handlers
    const handleSortUp = (field: string) => {
        if (sortFieldUp === field) {
            setSortDirectionUp((prev) => (prev === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortFieldUp(field);
            setSortDirectionUp('asc');
        }
    };

    const handleSortDown = (field: string) => {
        if (sortFieldDown === field) {
            setSortDirectionDown((prev) => (prev === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortFieldDown(field);
            setSortDirectionDown('asc');
        }
    };

    // Reset/clear form (equivalent to Clearid / $state.reload())
    const handleClear = async (reloadData = true) => {
        setType12('1');
        setAmayId('');
        setAmclId('');
        setAmsId('');
        setIsmsId('');
        setBatchName('');
        setAsasbId1('');
        setAsasbId(0);
        setStudListVisible(false);
        setStudentList([]);
        setEditedStudentList([]);
        setEditButtonFlag(false);
        setEditRecord(false);
        setSubmitted(false);
        setSearchUpperGrid('');
        setCurrentPageUp(1);
        if (reloadData) {
            await refetchAll();
        }
    };

    // Radio button change (equivalent to getDataByType)
    const handleTypeChange = (value: string) => {
        const nextType = value === '2' ? '2' : '1';
        setType12(nextType);
        setAmayId('');
        setAmclId('');
        setAmsId('');
        setIsmsId('');
        setBatchName('');
        setAsasbId1('');
        setAsasbId(0);
        setStudListVisible(false);
        setStudentList([]);
        setEditRecord(false);
        setEditButtonFlag(false);
        setSubmitted(false);
        setSearchUpperGrid('');
        setCurrentPageUp(1);
    };

    // Section change -> GetStudentListByYearAndCLassSection
    const handleSectionChange = (sectionValue: string) => {
        setAmsId(sectionValue);
        setIsmsId('');
        setBatchName('');
        setAsasbId1('');
        setCurrentPageUp(1);

        if (!amayId || !amclId || !sectionValue) {
            setStudListVisible(false);
            setStudentList([]);
            return;
        }

        getStudentsMutation.mutate(
            {
                FormType: 'onselect',
                ASMAY_Id: Number(amayId),
                ASMCL_Id: Number(amclId),
                ASMS_Id: Number(sectionValue)
            },
            {
                onSuccess: (response) => {
                    const payload = unwrapPayload<Record<string, unknown>>(response);
                    const list = toArray<IBatchwiseStudent>(payload.studentList);
                    const studentCount = Number(payload.studentCount ?? list.length);

                    if (studentCount > 0 && list.length > 0) {
                        setStudentList(list.map((student) => ({ ...student, Selected: Boolean(student.Selected) })));
                        setStudListVisible(true);
                        setEditButtonFlag(false);
                    } else {
                        setStudListVisible(false);
                        setStudentList([]);
                        toast.error('No Students are found to display');
                        setAmsId('');
                        setIsmsId('');
                        setBatchName('');
                        setAsasbId1('');
                        setSubmitted(false);
                    }
                },
                onError: (err) => {
                    setStudListVisible(false);
                    setStudentList([]);
                    toast.error(typeof err === 'string' ? err : 'Failed to load students');
                }
            }
        );
    };

    // Subject change -> getbatchname (when Update Branch is selected)
    const handleSubjectChange = (subjectValue: string) => {
        setIsmsId(subjectValue);
        setAsasbId1('');

        if (type12 === '2' && amayId && amclId && amsId && subjectValue) {
            getBatchNameMutation.mutate(
                {
                    ASMAY_Id: Number(amayId),
                    ASMCL_Id: Number(amclId),
                    ASMS_Id: Number(amsId),
                    AMSU_Id: Number(subjectValue)
                },
                {
                    onSuccess: (response) => {
                        const payload = unwrapPayload<Record<string, unknown>>(response);
                        const list = toArray<IBatchwiseBatchOption>(payload.batchList);
                        const count = Number(payload.countbatchlist ?? list.length);

                        if (count > 0 && list.length > 0) {
                            setBatchList(list);
                        } else {
                            toast.error('No Records Found');
                            setIsmsId('');
                            setAsasbId1('');
                        }
                    },
                    onError: (err) => {
                        toast.error(typeof err === 'string' ? err : 'Failed to load batch names');
                        setIsmsId('');
                        setAsasbId1('');
                    }
                }
            );
        }
    };

    // Batch dropdown change -> getbatchwisestdlist
    const handleBatchSelectChange = (batchIdValue: string) => {
        setAsasbId1(batchIdValue);

        if (!amayId || !amclId || !amsId || !ismsId || !batchIdValue) return;

        getBatchwiseStdListMutation.mutate(
            {
                ASMAY_Id: Number(amayId),
                ASMCL_Id: Number(amclId),
                ASMS_Id: Number(amsId),
                AMSU_Id: Number(ismsId),
                ASASB_Id: Number(batchIdValue)
            },
            {
                onSuccess: (response) => {
                    const payload = unwrapPayload<Record<string, unknown>>(response);
                    const batchStudents = toArray<IBatchwiseStudentRef>(payload.batchwisestdlist);
                    const count = Number(payload.countbatchlist ?? batchStudents.length);

                    if (count > 0 && batchStudents.length > 0) {
                        setStudentList((prev) =>
                            prev.map((stdSectionWise) => {
                                const matched = batchStudents.some(
                                    (stdBatchWise) =>
                                        stdSectionWise.amsT_AdmNo === stdBatchWise.admno &&
                                        stdSectionWise.amsT_RegistrationNo === stdBatchWise.regno
                                );
                                return { ...stdSectionWise, Selected: matched };
                            })
                        );
                    } else {
                        toast.error('No Records Found');
                        handleClear(true);
                    }
                },
                onError: (err) => {
                    toast.error(typeof err === 'string' ? err : 'Failed to load batch student list');
                }
            }
        );
    };

    // Checkbox handlers
    const handleCheckAll = (checked: boolean) => {
        setStudentList((prev) => prev.map((student) => ({ ...student, Selected: checked })));
    };

    const handleToggleStudent = (amsTId: number, checked: boolean) => {
        setStudentList((prev) => prev.map((student) => (student.amsT_Id === amsTId ? { ...student, Selected: checked } : student)));
    };

    // Save handler (equivalent to saveDetails)
    const handleSave = () => {
        setSubmitted(true);

        const isBatchValid = type12 === '1' ? batchName.trim().length >= 2 && batchName.trim().length <= 20 : Boolean(asasbId1);

        if (!type12 || !amayId || !amclId || !amsId || !ismsId || !isBatchValid) {
            return;
        }

        const studentsToSave = editRecord ? editedStudentList : selectedStudents;

        if (!editRecord && studentsToSave.length === 0) {
            toast.warning('Select Atleast One Checkbox to Proceed');
            return;
        }

        saveMutation.mutate(
            {
                ASASB_Id: asasbId > 0 ? asasbId : undefined,
                ASMAY_Id: Number(amayId),
                ASMCL_Id: Number(amclId),
                ASMS_Id: Number(amsId),
                AMSU_Id: Number(ismsId),
                ASASB_BatchName: type12 === '1' ? batchName.trim() : undefined,
                ASASB_Id1: type12 === '2' && asasbId1 ? Number(asasbId1) : undefined,
                type12,
                selectedstudents: studentsToSave
            },
            {
                onSuccess: async (response) => {
                    const payload = unwrapPayload<Record<string, unknown>>(response);
                    const returnVal = payload.returnVal ?? response?.returnVal;
                    const message = String(payload.message ?? response?.message ?? '');

                    if (returnVal === true) {
                        toast.success('Record Saved/Updated Successfully', message ? { description: message } : undefined);
                    } else if (returnVal === false) {
                        toast.error('Record not Saved/Updated', message ? { description: message } : undefined);
                    } else if (response?.success === true) {
                        toast.success('Record Saved/Updated Successfully', message ? { description: message } : undefined);
                    } else {
                        toast.error('Record not Saved/Updated', message ? { description: message } : undefined);
                    }
                    await handleClear(true);
                },
                onError: (err) => {
                    toast.error('Record not Saved/Updated', {
                        description: typeof err === 'string' ? err : 'An error occurred while saving'
                    });
                }
            }
        );
    };

    const isFormBusy =
        isInitialLoading ||
        getStudentsMutation.isPending ||
        getBatchNameMutation.isPending ||
        getBatchwiseStdListMutation.isPending ||
        saveMutation.isPending;

    return (
        <div className='min-h-screen'>
            <div className='container space-y-4 p-1'>
                {/* Form Section */}
                <CollapsibleSection
                    title='Batch Wise Student Mapping'
                    defaultOpen={true}
                    variant='default'
                    size='lg'
                    className='shadow-lg transition-shadow duration-300 hover:shadow-xl'>
                    <div className='space-y-6'>
                        {/* Radio Mode Selector (matches legacy .well) */}
                        <div className='rounded-md border border-border bg-muted/40 p-4'>
                            <RadioGroup
                                value={type12}
                                onValueChange={handleTypeChange}
                                className='flex flex-wrap items-center justify-center gap-8'>
                                <div className='flex items-center space-x-2'>
                                    <RadioGroupItem value='1' id='batch-type-create' />
                                    <Label htmlFor='batch-type-create' className='cursor-pointer font-medium text-sm'>
                                        Create New Branch
                                    </Label>
                                </div>
                                <div className='flex items-center space-x-2'>
                                    <RadioGroupItem value='2' id='batch-type-update' />
                                    <Label htmlFor='batch-type-update' className='cursor-pointer font-medium text-sm'>
                                        Update Branch
                                    </Label>
                                </div>
                            </RadioGroup>
                            {submitted && !type12 && (
                                <p className='mt-2 text-center font-medium text-destructive text-xs'>Select any one of the radio button</p>
                            )}
                        </div>

                        {/* Filter Form Fields */}
                        <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
                            {/* Academic Year */}
                            <div className='grid grid-cols-1 items-start gap-2 md:grid-cols-[150px_1fr] md:gap-4'>
                                <Label className='text-left font-medium text-sm md:pt-2 md:text-right'>
                                    Academic Year:<span className='text-red-500'>*</span>
                                </Label>
                                <div className='space-y-1'>
                                    <Select
                                        value={amayId}
                                        onValueChange={(value) => {
                                            setAmayId(value);
                                            setAmclId('');
                                            setAmsId('');
                                            setIsmsId('');
                                            setBatchName('');
                                            setAsasbId1('');
                                            setStudListVisible(false);
                                            setStudentList([]);
                                        }}
                                        disabled={asasbId > 0 || isInitialLoading}>
                                        <SelectTrigger>
                                            <SelectValue placeholder='-Select-' />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {yearList.map((option) => (
                                                <SelectItem key={option.asmaY_Id} value={String(option.asmaY_Id)}>
                                                    {option.asmaY_Year}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {submitted && !amayId && <p className='font-medium text-destructive text-xs'>Select Academic Year</p>}
                                </div>
                            </div>

                            {/* Class */}
                            <div className='grid grid-cols-1 items-start gap-2 md:grid-cols-[150px_1fr] md:gap-4'>
                                <Label className='text-left font-medium text-sm md:pt-2 md:text-right'>
                                    Class:<span className='text-red-500'>*</span>
                                </Label>
                                <div className='space-y-1'>
                                    <Select
                                        value={amclId}
                                        onValueChange={(value) => {
                                            setAmclId(value);
                                            setAmsId('');
                                            setIsmsId('');
                                            setBatchName('');
                                            setAsasbId1('');
                                            setStudListVisible(false);
                                            setStudentList([]);
                                        }}
                                        disabled={asasbId > 0 || !amayId}>
                                        <SelectTrigger>
                                            <SelectValue placeholder='-Select-' />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {classList.map((option) => (
                                                <SelectItem key={option.asmcL_Id} value={String(option.asmcL_Id)}>
                                                    {option.asmcL_ClassName}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {submitted && !amclId && <p className='font-medium text-destructive text-xs'>Select Class</p>}
                                </div>
                            </div>

                            {/* Section */}
                            <div className='grid grid-cols-1 items-start gap-2 md:grid-cols-[150px_1fr] md:gap-4'>
                                <Label className='text-left font-medium text-sm md:pt-2 md:text-right'>
                                    Section:<span className='text-red-500'>*</span>
                                </Label>
                                <div className='space-y-1'>
                                    <Select value={amsId} onValueChange={handleSectionChange} disabled={asasbId > 0 || !amclId}>
                                        <SelectTrigger>
                                            <SelectValue placeholder='-Select-' />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {sectionList.map((option) => (
                                                <SelectItem key={option.asmS_Id} value={String(option.asmS_Id)}>
                                                    {option.asmC_SectionName}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {submitted && !amsId && <p className='font-medium text-destructive text-xs'>Select Section</p>}
                                </div>
                            </div>

                            {/* Subject */}
                            <div className='grid grid-cols-1 items-start gap-2 md:grid-cols-[150px_1fr] md:gap-4'>
                                <Label className='text-left font-medium text-sm md:pt-2 md:text-right'>
                                    Subject:<span className='text-red-500'>*</span>
                                </Label>
                                <div className='space-y-1'>
                                    <Select value={ismsId} onValueChange={handleSubjectChange} disabled={asasbId > 0 || !amsId}>
                                        <SelectTrigger>
                                            <SelectValue placeholder='-Select-' />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {subjectList.map((option) => (
                                                <SelectItem key={option.ismS_Id} value={String(option.ismS_Id)}>
                                                    {option.ismS_SubjectName}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {submitted && !ismsId && <p className='font-medium text-destructive text-xs'>Select Subject</p>}
                                </div>
                            </div>

                            {/* Batch Name (Text input for Create, Dropdown for Update) */}
                            <div className='grid grid-cols-1 items-start gap-2 md:grid-cols-[150px_1fr] md:gap-4'>
                                <Label className='text-left font-medium text-sm md:pt-2 md:text-right'>
                                    Batch Name:<span className='text-red-500'>*</span>
                                </Label>
                                {type12 === '1' ? (
                                    <div className='space-y-1'>
                                        <Input
                                            type='text'
                                            value={batchName}
                                            onPaste={(e) => e.preventDefault()}
                                            onChange={(e) => {
                                                const sanitized = e.target.value.replace(/[^a-zA-Z0-9\s]/g, '').slice(0, 20);
                                                setBatchName(sanitized);
                                            }}
                                            maxLength={20}
                                            minLength={2}
                                            disabled={!ismsId}
                                            placeholder='Enter batch name'
                                        />
                                        {submitted && !batchName.trim() && (
                                            <p className='font-medium text-destructive text-xs'>Enter Batch</p>
                                        )}
                                        {submitted && batchName.trim().length > 0 && batchName.trim().length < 2 && (
                                            <p className='font-medium text-destructive text-xs'>Batch name must be at least 2 characters</p>
                                        )}
                                    </div>
                                ) : (
                                    <div className='space-y-1'>
                                        <Select value={asasbId1} onValueChange={handleBatchSelectChange} disabled={!ismsId}>
                                            <SelectTrigger>
                                                <SelectValue placeholder='-Select-' />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {batchList.map((option) => (
                                                    <SelectItem key={option.asasB_Id} value={String(option.asasB_Id)}>
                                                        {option.asasB_BatchName}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {submitted && !asasbId1 && <p className='font-medium text-destructive text-xs'>Select Batch</p>}
                                    </div>
                                )}
                            </div>
                        </div>

                        {isFormBusy && (
                            <div className='flex items-center justify-center gap-2 text-muted-foreground text-sm'>
                                <Loader2 className='h-4 w-4 animate-spin text-primary' />
                                <span>Loading...</span>
                            </div>
                        )}
                    </div>
                </CollapsibleSection>

                {/* Student List Section (Upper Grid) */}
                {studListVisible && (
                    <CollapsibleSection
                        title='Student List'
                        defaultOpen={true}
                        variant='default'
                        size='lg'
                        className='shadow-lg transition-shadow duration-300 hover:shadow-xl'>
                        <div className='mb-4 flex justify-end'>
                            <div className='relative w-full sm:w-80'>
                                <Input
                                    type='text'
                                    placeholder='search here...'
                                    value={searchUpperGrid}
                                    onChange={(e) => {
                                        setSearchUpperGrid(e.target.value);
                                        setCurrentPageUp(1);
                                    }}
                                    className='pr-9'
                                />
                                <Search className='-translate-y-1/2 pointer-events-none absolute top-1/2 right-3 h-4 w-4 text-muted-foreground' />
                            </div>
                        </div>

                        <div className='overflow-hidden rounded-md border border-border'>
                            <Table>
                                <TableHeader>
                                    <TableRow className='grid-header-row'>
                                        <TableHead className='grid-header-cell w-20 text-center'>SL.NO.</TableHead>
                                        <TableHead className='grid-header-cell w-14 text-center'>
                                            <div className='flex items-center justify-center'>
                                                <Checkbox
                                                    checked={selectedAll}
                                                    onCheckedChange={(checked) => handleCheckAll(checked === true)}
                                                    aria-label='Select all students'
                                                />
                                            </div>
                                        </TableHead>
                                        <TableHead className='grid-header-cell'>
                                            <SortHeader
                                                label='Student Name'
                                                field='amsT_FirstName'
                                                activeField={sortFieldUp}
                                                direction={sortDirectionUp}
                                                onSort={handleSortUp}
                                            />
                                        </TableHead>
                                        <TableHead className='grid-header-cell'>
                                            <SortHeader
                                                label='ADMISSION NO.'
                                                field='amsT_AdmNo'
                                                activeField={sortFieldUp}
                                                direction={sortDirectionUp}
                                                onSort={handleSortUp}
                                            />
                                        </TableHead>
                                        <TableHead className='grid-header-cell'>
                                            <SortHeader
                                                label='Registration NO.'
                                                field='amsT_RegistrationNo'
                                                activeField={sortFieldUp}
                                                direction={sortDirectionUp}
                                                onSort={handleSortUp}
                                            />
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {paginatedUpperStudents.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={5} className='py-8 text-center text-muted-foreground'>
                                                No matching students found
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        paginatedUpperStudents.map((user, index) => (
                                            <TableRow key={user.amsT_Id ?? `${user.amsT_AdmNo}-${index}`} className='odd:bg-muted/20'>
                                                <TableCell className='text-center font-medium'>
                                                    {(currentPageUp - 1) * itemsPerPageUp + index + 1}
                                                </TableCell>
                                                <TableCell className='text-center'>
                                                    <div className='flex items-center justify-center'>
                                                        <Checkbox
                                                            checked={Boolean(user.Selected)}
                                                            onCheckedChange={(checked) =>
                                                                handleToggleStudent(user.amsT_Id, checked === true)
                                                            }
                                                            aria-label={`Select ${user.studentname ?? 'student'}`}
                                                        />
                                                    </div>
                                                </TableCell>
                                                <TableCell className='text-left'>{user.studentname}</TableCell>
                                                <TableCell className='text-left'>{user.amsT_AdmNo}</TableCell>
                                                <TableCell className='text-left'>{user.amsT_RegistrationNo}</TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>

                        <PaginationBar
                            currentPage={currentPageUp}
                            totalPages={totalPagesUp}
                            totalItems={filteredUpperStudents.length}
                            itemsPerPage={itemsPerPageUp}
                            onPageChange={setCurrentPageUp}
                        />

                        <hr />

                        <div className='flex justify-center gap-4 pt-2'>
                            <Button
                                type='button'
                                className='w-32 bg-[#3b82f6] text-white hover:bg-[#2563eb]'
                                onClick={handleSave}
                                disabled={saveMutation.isPending}>
                                {saveMutation.isPending ? (
                                    <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                                ) : (
                                    <Save className='mr-2 h-4 w-4' />
                                )}
                                Save
                            </Button>
                            <Button
                                type='button'
                                variant='destructive'
                                className='w-32 bg-[#f97316] text-white hover:bg-[#ea580c]'
                                onClick={() => handleClear(true)}
                                disabled={saveMutation.isPending}>
                                <X className='mr-2 h-4 w-4' />
                                Clear
                            </Button>
                        </div>
                    </CollapsibleSection>
                )}

                {/* Mapped List Section (Lower Grid) */}
                {adtableBwsl && (
                    <CollapsibleSection
                        title='BATCH WISE STUDENT MAPPED List'
                        defaultOpen={true}
                        variant='default'
                        size='lg'
                        className='shadow-lg transition-shadow duration-300 hover:shadow-xl'>
                        <div className='mb-4 grid grid-cols-1 items-center gap-4 md:grid-cols-3'>
                            <div className='flex items-center gap-2'>
                                <span className='font-semibold text-sm'>Total Grid Records :</span>
                                <Badge variant='secondary' shape='pill'>
                                    {presentCountGrid}
                                </Badge>
                            </div>
                            <div className='flex items-center gap-2'>
                                {searchValue.trim() !== '' && (
                                    <>
                                        <span className='font-semibold text-sm'>Total Records Searched :</span>
                                        <Badge variant='purple' shape='pill'>
                                            {filteredMappedList.length}
                                        </Badge>
                                    </>
                                )}
                            </div>
                            <div className='flex justify-end'>
                                <div className='relative w-full md:w-80'>
                                    <Input
                                        type='text'
                                        placeholder='search here...'
                                        value={searchValue}
                                        onChange={(e) => {
                                            setSearchValue(e.target.value);
                                            setCurrentPageDown(1);
                                        }}
                                        className='pr-9'
                                    />
                                    <Search className='-translate-y-1/2 pointer-events-none absolute top-1/2 right-3 h-4 w-4 text-muted-foreground' />
                                </div>
                            </div>
                        </div>

                        <div className='overflow-hidden rounded-md border border-border'>
                            <Table>
                                <TableHeader>
                                    <TableRow className='grid-header-row'>
                                        <TableHead className='grid-header-cell w-20 text-center'>SL.NO.</TableHead>
                                        <TableHead className='grid-header-cell'>
                                            <SortHeader
                                                label='Student Name'
                                                field='amsT_FirstName'
                                                activeField={sortFieldDown}
                                                direction={sortDirectionDown}
                                                onSort={handleSortDown}
                                            />
                                        </TableHead>
                                        <TableHead className='grid-header-cell text-center'>
                                            <SortHeader
                                                label='Year'
                                                field='asmaY_Year'
                                                activeField={sortFieldDown}
                                                direction={sortDirectionDown}
                                                onSort={handleSortDown}
                                                className='mx-auto'
                                            />
                                        </TableHead>
                                        <TableHead className='grid-header-cell'>
                                            <SortHeader
                                                label='Class'
                                                field='asmcL_ClassName'
                                                activeField={sortFieldDown}
                                                direction={sortDirectionDown}
                                                onSort={handleSortDown}
                                            />
                                        </TableHead>
                                        <TableHead className='grid-header-cell'>
                                            <SortHeader
                                                label='Section'
                                                field='asmC_SectionName'
                                                activeField={sortFieldDown}
                                                direction={sortDirectionDown}
                                                onSort={handleSortDown}
                                            />
                                        </TableHead>
                                        <TableHead className='grid-header-cell'>
                                            <SortHeader
                                                label='Subject'
                                                field='amsU_Name'
                                                activeField={sortFieldDown}
                                                direction={sortDirectionDown}
                                                onSort={handleSortDown}
                                            />
                                        </TableHead>
                                        <TableHead className='grid-header-cell'>
                                            <SortHeader
                                                label='Batch Name'
                                                field='asasB_BatchName'
                                                activeField={sortFieldDown}
                                                direction={sortDirectionDown}
                                                onSort={handleSortDown}
                                            />
                                        </TableHead>
                                        <TableHead className='grid-header-cell'>
                                            <SortHeader
                                                label='Student Strength'
                                                field='asasB_StudentStrenth'
                                                activeField={sortFieldDown}
                                                direction={sortDirectionDown}
                                                onSort={handleSortDown}
                                            />
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {paginatedMappedList.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={8} className='py-8 text-center text-muted-foreground'>
                                                No records found
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        paginatedMappedList.map((user, index) => (
                                            <TableRow key={user.asasbS_Id ?? `${user.asasB_Id}-${index}`} className='odd:bg-muted/20'>
                                                <TableCell className='text-center font-medium'>
                                                    {itemsPerPageDown * (currentPageDown - 1) + index + 1}
                                                </TableCell>
                                                <TableCell className='text-left'>{user.namme}</TableCell>
                                                <TableCell className='text-center'>{user.asmaY_Year}</TableCell>
                                                <TableCell className='text-left'>{user.asmcL_ClassName}</TableCell>
                                                <TableCell className='text-left'>{user.asmC_SectionName}</TableCell>
                                                <TableCell className='text-left'>{user.amsU_Name}</TableCell>
                                                <TableCell className='text-left'>{user.asasB_BatchName}</TableCell>
                                                <TableCell className='text-left'>{user.asasB_StudentStrenth}</TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>

                        <PaginationBar
                            currentPage={currentPageDown}
                            totalPages={totalPagesDown}
                            totalItems={filteredMappedList.length}
                            itemsPerPage={itemsPerPageDown}
                            onPageChange={setCurrentPageDown}
                        />

                        {editButtonFlag && (
                            <div className='mt-6 flex justify-center gap-4'>
                                <Button
                                    type='button'
                                    className='w-32 bg-[#3b82f6] text-white hover:bg-[#2563eb]'
                                    onClick={handleSave}
                                    disabled={saveMutation.isPending}>
                                    <Save className='mr-2 h-4 w-4' />
                                    Save
                                </Button>
                                <Button
                                    type='button'
                                    variant='destructive'
                                    className='w-32 bg-[#f97316] text-white hover:bg-[#ea580c]'
                                    onClick={() => handleClear(true)}
                                    disabled={saveMutation.isPending}>
                                    <X className='mr-2 h-4 w-4' />
                                    Clear
                                </Button>
                            </div>
                        )}
                    </CollapsibleSection>
                )}
            </div>
        </div>
    );
}
