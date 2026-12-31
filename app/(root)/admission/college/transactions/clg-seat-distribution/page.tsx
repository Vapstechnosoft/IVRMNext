'use client';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
    useClgSeatDistributionInitialData,
    useGetClgSeatDistributionBranches,
    useGetClgSeatDistributionCategories,
    useGetClgSeatDistributionCourses,
    useGetClgSeatDistributionSemesters,
    useSaveClgSeatDistribution
} from '@/hooks/college/useClgSeatDistribution';
import type {
    IClgSeatCategoryItem,
    IClgSeatDistributionBranch,
    IClgSeatDistributionBranchDetail,
    IClgSeatDistributionCourse,
    IClgSeatDistributionRecord,
    IClgSeatDistributionSemester,
    IClgSeatDistributionYear
} from '@/types/college/transactions';
import { Loader2, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import { DistributionGrid } from './_components/distribution-grid';
import { SeatDistributionList } from './_components/seat-distribution-list';

function extractArray<T = any>(val: any): T[] {
    if (Array.isArray(val)) return val;
    if (val && Array.isArray(val.$values)) return val.$values;
    return [];
}

function normalizeResponse(res: any): Record<string, any> {
    if (!res) return {};
    const rawData = res?.data ?? res?.rawResponse ?? res;
    let parsedData = rawData;
    if (typeof rawData === 'string') {
        try {
            parsedData = JSON.parse(rawData);
        } catch {
            parsedData = {};
        }
    }
    return {
        ...(typeof res === 'object' && res ? res : {}),
        ...(typeof parsedData === 'object' && parsedData ? parsedData : {})
    };
}

export default function ClgSeatDistributionPage() {
    const { data: initialResponse, isLoading, refetchAll } = useClgSeatDistributionInitialData();
    const getCoursesMutation = useGetClgSeatDistributionCourses();
    const getBranchesMutation = useGetClgSeatDistributionBranches();
    const getSemestersMutation = useGetClgSeatDistributionSemesters();
    const getCategoriesMutation = useGetClgSeatDistributionCategories();
    const saveMutation = useSaveClgSeatDistribution();

    const [asmaY_Id, setAsmaY_Id] = useState<string>('');
    const [amcO_Id, setAmcO_Id] = useState<string>('');
    const [amB_Id, setAmB_Id] = useState<string>('');
    const [amB_StudentCapacity, setAmB_StudentCapacity] = useState<string>('');

    const [getYear, setGetYear] = useState<IClgSeatDistributionYear[]>([]);
    const [getCourse, setGetCourse] = useState<IClgSeatDistributionCourse[]>([]);
    const [getBranch, setGetBranch] = useState<IClgSeatDistributionBranch[]>([]);
    const [getBranchDetails, setGetBranchDetails] = useState<IClgSeatDistributionBranchDetail[]>([]);
    const [getSemester, setGetSemester] = useState<IClgSeatDistributionSemester[]>([]);
    const [getSeatCategory, setGetSeatCategory] = useState<IClgSeatCategoryItem[]>([]);
    const [getSeatsdetails, setGetSeatsdetails] = useState<IClgSeatDistributionRecord[]>([]);
    const [presentCountgrid, setPresentCountgrid] = useState<number>(0);

    const [usercheck, setUsercheck] = useState<boolean>(false);
    const [searchchkbx, setSearchchkbx] = useState<string>('');
    const [submitted, setSubmitted] = useState<boolean>(false);
    const [itemsPerPage, setItemsPerPage] = useState<number>(10);

    // Read pagination config from localStorage matching AngularJS controller
    useEffect(() => {
        try {
            const raw = localStorage.getItem('ivrmgeneralconfiglist');
            if (raw) {
                const ivrmcofigsettings = JSON.parse(raw);
                if (Array.isArray(ivrmcofigsettings) && ivrmcofigsettings.length > 0) {
                    const perPage = Number(ivrmcofigsettings[0]?.ivrmgC_PagePagination);
                    if (perPage > 0) {
                        setItemsPerPage(perPage);
                    }
                }
            }
        } catch {
            setItemsPerPage(10);
        }
    }, []);

    // Normalize initial load response
    useEffect(() => {
        if (!initialResponse) return;
        const promise = normalizeResponse(initialResponse);
        const seats = extractArray<IClgSeatDistributionRecord>(promise.getSeatsdetails ?? promise.seatsdetails ?? promise.getseatsdetails);
        const rawYears = extractArray<any>(
            promise.getYear ?? promise.getyear ?? promise.yearList ?? promise.yearlist ?? promise.accyearlist ?? promise.allAcademicYear
        );
        const years: IClgSeatDistributionYear[] = rawYears.map((y: any) => ({
            ...y,
            asmaY_Id: y.asmaY_Id ?? y.ASMAY_Id ?? y.asmay_Id,
            asmaY_Year: y.asmaY_Year ?? y.ASMAY_Year ?? y.asmay_Year
        }));

        setGetSeatsdetails(seats);
        setPresentCountgrid(seats.length);
        setGetYear(years);

        const preselectedYear = years.find((y) => y.Selected === true);
        if (preselectedYear) {
            const yearId = String(preselectedYear.asmaY_Id);
            setAsmaY_Id(yearId);
            onyearchange(yearId);
        }
    }, [initialResponse]);

    // Academic Year Change
    const onyearchange = (yearId: string) => {
        setAsmaY_Id(yearId);
        setAmcO_Id('');
        setAmB_Id('');
        setGetCourse([]);
        setGetBranch([]);
        setGetBranchDetails([]);
        setAmB_StudentCapacity('');
        setGetSemester([]);
        setGetSeatCategory([]);
        setUsercheck(false);

        if (!yearId) return;

        getCoursesMutation.mutate(
            { ASMAY_Id: Number(yearId) },
            {
                onSuccess: (res) => {
                    const promise = normalizeResponse(res);
                    const directData = extractArray<any>((res as any)?.data);
                    const rawCourses =
                        directData.length > 0
                            ? directData
                            : extractArray<any>(promise.getCourse ?? promise.getcourse ?? promise.courselist ?? promise.courseList);
                    const courses: IClgSeatDistributionCourse[] = rawCourses.map((c: any) => ({
                        ...c,
                        amcO_Id: c.amcO_Id ?? c.AMCO_Id ?? c.amco_Id,
                        amcO_CourseName: c.amcO_CourseName ?? c.AMCO_CourseName ?? c.amco_CourseName
                    }));
                    setGetCourse(courses);
                    const preselectedCourse = courses.find((c) => c.Selected === true);
                    if (preselectedCourse) {
                        const courseId = String(preselectedCourse.amcO_Id);
                        setAmcO_Id(courseId);
                    }
                }
            }
        );
    };

    // Course Change
    const onCoursechange = (courseId: string) => {
        setAmcO_Id(courseId);
        setAmB_Id('');
        setGetBranch([]);
        setGetBranchDetails([]);
        setAmB_StudentCapacity('');
        setGetSemester([]);
        setGetSeatCategory([]);
        setUsercheck(false);

        if (!asmaY_Id || !courseId) return;

        getBranchesMutation.mutate(
            { ASMAY_Id: Number(asmaY_Id), AMCO_Id: Number(courseId) },
            {
                onSuccess: (res) => {
                    const promise = normalizeResponse(res);
                    const directData = extractArray<any>((res as any)?.data);
                    const rawBranches =
                        directData.length > 0
                            ? directData
                            : extractArray<any>(promise.getBranch ?? promise.getbranch ?? promise.branchlist ?? promise.branchList);
                    const branches: IClgSeatDistributionBranch[] = rawBranches.map((b: any) => ({
                        ...b,
                        amB_Id: b.amB_Id ?? b.AMB_Id ?? b.amb_Id,
                        amB_BranchName: b.amB_BranchName ?? b.AMB_BranchName ?? b.amb_BranchName
                    }));
                    setGetBranch(branches);
                    const preselectedBranch = branches.find((b) => b.Selected === true);
                    if (preselectedBranch) {
                        setAmB_Id(String(preselectedBranch.amB_Id));
                    }
                }
            }
        );
    };

    // Branch Change
    const onBranchchange = (branchId: string) => {
        setAmB_Id(branchId);
        setGetBranchDetails([]);
        setAmB_StudentCapacity('');
        setGetSemester([]);
        setGetSeatCategory([]);
        setUsercheck(false);

        if (!asmaY_Id || !amcO_Id || !branchId) return;

        getSemestersMutation.mutate(
            { ASMAY_Id: Number(asmaY_Id), AMCO_Id: Number(amcO_Id), AMB_Id: Number(branchId) },
            {
                onSuccess: (res) => {
                    const promise = normalizeResponse(res);
                    const rawBranchDetails = extractArray<any>(promise.getBranchDetails ?? promise.getbranchdetails);
                    const branchDetails: IClgSeatDistributionBranchDetail[] = rawBranchDetails.map((d: any) => ({
                        ...d,
                        amB_Id: d.amB_Id ?? d.AMB_Id ?? d.amb_Id,
                        amB_AidedUnAided: d.amB_AidedUnAided ?? d.AMB_AidedUnAided ?? d.amb_AidedUnAided,
                        amB_StudentCapacity: d.amB_StudentCapacity ?? d.AMB_StudentCapacity ?? d.amb_StudentCapacity
                    }));
                    setGetBranchDetails(branchDetails);
                    if (branchDetails.length > 0) {
                        setAmB_StudentCapacity(String(branchDetails[0].amB_StudentCapacity ?? ''));
                    }

                    const rawSemesters = extractArray<any>(promise.getSemester ?? promise.getsemester ?? promise.semesterlist);
                    const semesters: IClgSeatDistributionSemester[] = rawSemesters.map((se: any) => ({
                        ...se,
                        amsE_Id: se.amsE_Id ?? se.AMSE_Id ?? se.amse_Id,
                        amsE_SEMName: se.amsE_SEMName ?? se.AMSE_SEMName ?? se.amse_SEMName,
                        checkedsub: true
                    }));
                    setGetSemester(semesters);
                    setUsercheck(true);
                }
            }
        );
    };

    // Semester Select All
    const all_check = (checked: boolean) => {
        setUsercheck(checked);
        setGetSemester((prev) => prev.map((itm) => ({ ...itm, checkedsub: checked })));
    };

    const togchkbx = (semId: number) => {
        setGetSemester((prev) => {
            const updated = prev.map((itm) => (itm.amsE_Id === semId ? { ...itm, checkedsub: !itm.checkedsub } : itm));
            setUsercheck(updated.every((options) => Boolean(options.checkedsub)));
            return updated;
        });
    };

    const isOptionsRequired = () => {
        return !getSemester.some((options) => Boolean(options.checkedsub));
    };

    const filteredSemesters = useMemo(() => {
        if (!searchchkbx.trim()) return getSemester;
        const term = searchchkbx.toLowerCase();
        return getSemester.filter((sem) => (sem.amsE_SEMName || '').toLowerCase().includes(term));
    }, [getSemester, searchchkbx]);

    const isFormValid = () => {
        return Boolean(asmaY_Id && amcO_Id && amB_Id && !isOptionsRequired());
    };

    // Search / Get Category Grid
    const get_Category = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        setSubmitted(true);

        if (!isFormValid()) {
            return;
        }

        getCategoriesMutation.mutate(
            {
                ASMAY_Id: Number(asmaY_Id),
                AMCO_Id: Number(amcO_Id),
                AMB_Id: Number(amB_Id)
            },
            {
                onSuccess: (res) => {
                    const promise = normalizeResponse(res);
                    const seatCategories = extractArray<IClgSeatCategoryItem>(promise.getSeatCategory).map((item) => ({
                        ...item
                    }));
                    const existingDetails = extractArray<IClgSeatCategoryItem>(promise.getSeatsdetails1);

                    if (existingDetails.length > 0) {
                        seatCategories.forEach((sa) => {
                            existingDetails.forEach((sav) => {
                                if (sav.acQ_Id === sa.acQ_Id && sav.acqC_Id === sa.acqC_Id) {
                                    sa.xyz = true;
                                    sa.acscD_SeatPer = sav.acscD_SeatPer;
                                    sa.acscD_SeatNos = sav.acscD_SeatNos;
                                    sa.acscD_Remarks = sav.acscD_Remarks;
                                }
                            });
                        });
                    }

                    setGetSeatCategory(seatCategories);
                }
            }
        );
    };

    const handleOptionToggled = (index: number, checked: boolean) => {
        setGetSeatCategory((prev) =>
            prev.map((dd, idx) => {
                if (idx !== index) return dd;
                if (!checked) {
                    return {
                        ...dd,
                        xyz: false,
                        acscD_SeatPer: 0,
                        acscD_SeatNos: 0
                    };
                }
                return { ...dd, xyz: true };
            })
        );
    };

    const handleSeatChange = (index: number, field: 'acscD_SeatPer' | 'acscD_Remarks', value: string) => {
        setGetSeatCategory((prev) => prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item)));
    };

    // Check Seats calculation on blur
    const check_seats = (_user: IClgSeatCategoryItem) => {
        const capacity = Number(amB_StudentCapacity) || 0;
        let totnumsets = 0;

        setGetSeatCategory((prev) =>
            prev.map((seat) => {
                const updated = { ...seat };
                if (updated.xyz === true) {
                    const checkper = Number.parseInt(String(updated.acscD_SeatPer ?? '0'), 10) || 0;
                    updated.acscD_SeatNos = (capacity / 100) * checkper;
                }
                totnumsets += Number(updated.acscD_SeatNos || 0);

                if (totnumsets > capacity) {
                    Swal.fire(`Total Seats Available Is : ${capacity} Selected Seats Are :${totnumsets}`);
                    updated.xyz = false;
                    updated.acscD_SeatNos = 0;
                    updated.acscD_SeatPer = 0;
                }
                return updated;
            })
        );
    };

    // Clear / Reset
    const clear = () => {
        setAsmaY_Id('');
        setAmcO_Id('');
        setAmB_Id('');
        setAmB_StudentCapacity('');
        setGetCourse([]);
        setGetBranch([]);
        setGetBranchDetails([]);
        setGetSemester([]);
        setGetSeatCategory([]);
        setUsercheck(false);
        setSearchchkbx('');
        setSubmitted(false);
    };

    // Save
    const savedata = () => {
        setSubmitted(true);

        for (const obj of getSeatCategory) {
            if (obj.xyz === true && Number(obj.acscD_SeatPer) === 0) {
                Swal.fire('Please enter seat percentage more than 0%');
            }
        }

        const hasGridErrors = getSeatCategory.some((seat) => {
            if (!seat.xyz) return false;
            const perEmpty = seat.acscD_SeatPer === '' || seat.acscD_SeatPer === null || seat.acscD_SeatPer === undefined;
            const nosEmpty = seat.acscD_SeatNos === '' || seat.acscD_SeatNos === null || seat.acscD_SeatNos === undefined;
            const remEmpty = !seat.acscD_Remarks || !String(seat.acscD_Remarks).trim();
            return perEmpty || nosEmpty || remEmpty;
        });

        if (!isFormValid() || hasGridErrors) {
            return;
        }

        const sem: number[] = [];
        getSemester.forEach((itm) => {
            if (itm.checkedsub === true) {
                sem.push(itm.amsE_Id);
            }
        });

        const seats: {
            acQ_Id: number;
            acqC_Id: number;
            acscD_SeatPer: number | string;
            acscD_SeatNos: number | string;
            acscD_Remarks: string;
        }[] = [];

        getSeatCategory.forEach((seat) => {
            if (seat.xyz) {
                seats.push({
                    acQ_Id: seat.acQ_Id,
                    acqC_Id: seat.acqC_Id,
                    acscD_SeatPer: seat.acscD_SeatPer ?? 0,
                    acscD_SeatNos: seat.acscD_SeatNos ?? 0,
                    acscD_Remarks: seat.acscD_Remarks ?? ''
                });
            }
        });

        if (seats.length > 0) {
            const payload = {
                ASMAY_Id: Number(asmaY_Id),
                AMCO_Id: Number(amcO_Id),
                AMB_Id: Number(amB_Id),
                AMSE_Sem: sem,
                seat_data: seats
            };

            saveMutation.mutate(payload, {
                onSuccess: (res) => {
                    const promise = normalizeResponse(res);
                    const isSuccess = promise?.returnval === true || (res as any)?.success === true || promise?.success === true;
                    const acscDId = Number(promise?.acscD_Id ?? 0);

                    if (promise?.returnduplicatestatus === 'Duplicate') {
                        Swal.fire('Record already exist');
                    } else if (isSuccess) {
                        if (acscDId > 0) {
                            Swal.fire('Record Upadte Successfully');
                        } else {
                            Swal.fire((res as any)?.message || promise?.message || 'Record saved Successfully');
                        }
                    } else {
                        if (acscDId > 0) {
                            Swal.fire((res as any)?.message || promise?.message || 'Failed to update, please contact administrator');
                        } else {
                            Swal.fire((res as any)?.message || promise?.message || 'Failed to save, please contact administrator');
                        }
                    }
                    clear();
                    refetchAll();
                },
                onError: () => {
                    Swal.fire('Failed to save, please contact administrator');
                }
            });
        } else {
            Swal.fire('Select Atleast Subject To Save Data!!!');
        }
    };

    if (isLoading) {
        return (
            <div className='flex min-h-[50vh] flex-col items-center justify-center space-y-4'>
                <Loader2 className='h-8 w-8 animate-spin text-primary' />
                <p className='animate-pulse text-muted-foreground text-sm'>Loading Seat Distribution...</p>
            </div>
        );
    }

    const selectedBranchDetail = getBranchDetails.find((b) => String(b.amB_Id) === amB_Id) ?? getBranchDetails[0];

    return (
        <div className='min-h-screen space-y-6 p-4 md:p-6'>
            <CollapsibleSection title='Seat Distribution' defaultOpen={true} variant='default' size='lg' className='shadow-md'>
                <form onSubmit={get_Category} noValidate className='space-y-6'>
                    <div className='grid grid-cols-1 gap-6 lg:grid-cols-12'>
                        {/* Left Column */}
                        <div className='space-y-4 lg:col-span-6'>
                            {/* Academic Year */}
                            <div className='grid grid-cols-1 items-start gap-2 sm:grid-cols-12'>
                                <Label className='sm:col-span-4 sm:pt-2'>
                                    Academic Year :<span className='text-red-500'>*</span>
                                </Label>
                                <div className='sm:col-span-8'>
                                    <Select value={asmaY_Id} onValueChange={onyearchange}>
                                        <SelectTrigger>
                                            <SelectValue placeholder='Select Year' />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {getYear.map((option) => (
                                                <SelectItem key={option.asmaY_Id} value={String(option.asmaY_Id)}>
                                                    {option.asmaY_Year}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {submitted && !asmaY_Id && (
                                        <div className='mt-1 text-destructive text-xs'>Please Select Academic Year</div>
                                    )}
                                </div>
                            </div>

                            {/* Course */}
                            <div className='grid grid-cols-1 items-start gap-2 sm:grid-cols-12'>
                                <Label className='sm:col-span-4 sm:pt-2'>
                                    Course :<span className='text-red-500'>*</span>
                                </Label>
                                <div className='sm:col-span-8'>
                                    <Select value={amcO_Id} onValueChange={onCoursechange}>
                                        <SelectTrigger>
                                            <SelectValue placeholder='Select Course' />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {getCourse.map((option) => (
                                                <SelectItem key={option.amcO_Id} value={String(option.amcO_Id)}>
                                                    {option.amcO_CourseName}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {submitted && !amcO_Id && <div className='mt-1 text-destructive text-xs'>Please Select Course</div>}
                                </div>
                            </div>

                            {/* Branch */}
                            <div className='grid grid-cols-1 items-start gap-2 sm:grid-cols-12'>
                                <Label className='sm:col-span-4 sm:pt-2'>
                                    Branch :<span className='text-red-500'>*</span>
                                </Label>
                                <div className='sm:col-span-8'>
                                    <Select value={amB_Id} onValueChange={onBranchchange}>
                                        <SelectTrigger>
                                            <SelectValue placeholder='Select Branch' />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {getBranch.map((option) => (
                                                <SelectItem key={option.amB_Id} value={String(option.amB_Id)}>
                                                    {option.amB_BranchName}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {submitted && !amB_Id && <div className='mt-1 text-destructive text-xs'>Please Select Branch</div>}
                                </div>
                            </div>

                            {/* Branch Aided / UnAided */}
                            <div className='grid grid-cols-1 items-start gap-2 sm:grid-cols-12'>
                                <Label className='sm:col-span-4 sm:pt-2'>
                                    Branch Aided / UnAided :<span className='text-red-500'>*</span>
                                </Label>
                                <div className='sm:col-span-8'>
                                    <Select value={amB_Id} disabled>
                                        <SelectTrigger>
                                            <SelectValue placeholder={selectedBranchDetail?.amB_AidedUnAided || ''} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {getBranchDetails.map((option) => (
                                                <SelectItem key={option.amB_Id} value={String(option.amB_Id)}>
                                                    {option.amB_AidedUnAided}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {submitted && !amB_Id && (
                                        <div className='mt-1 text-destructive text-xs'>Please Select Branch Aided / UnAided</div>
                                    )}
                                </div>
                            </div>

                            {/* Total Strength */}
                            <div className='grid grid-cols-1 items-start gap-2 sm:grid-cols-12'>
                                <Label className='sm:col-span-4 sm:pt-2'>
                                    Total Strength:<span className='text-red-500'>*</span>
                                </Label>
                                <div className='sm:col-span-8'>
                                    <Input
                                        type='text'
                                        name='ts'
                                        disabled
                                        maxLength={3}
                                        value={amB_StudentCapacity}
                                        onPaste={(e) => e.preventDefault()}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            if (/^\d*$/.test(val)) {
                                                setAmB_StudentCapacity(val);
                                            }
                                        }}
                                    />
                                    {submitted && !amB_StudentCapacity && (
                                        <div className='mt-1 text-center text-destructive text-xs'>Enter Total Strength</div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Semesters */}
                        <div className='lg:col-span-6'>
                            <div className='grid grid-cols-1 items-start gap-2 sm:grid-cols-12'>
                                <Label className='sm:col-span-4 sm:pt-2'>
                                    Semester&apos;s : <span className='text-red-500'>*</span>
                                </Label>
                                <div className='sm:col-span-8'>
                                    <div className='max-h-56 space-y-2 overflow-y-auto rounded-md border p-3'>
                                        <Input
                                            type='text'
                                            value={searchchkbx}
                                            onChange={(e) => setSearchchkbx(e.target.value)}
                                            placeholder='search here...'
                                            className='mb-2'
                                        />
                                        <div className='flex items-center space-x-2'>
                                            <Checkbox
                                                id='sem-all'
                                                checked={usercheck}
                                                disabled
                                                onCheckedChange={(checked) => all_check(checked === true)}
                                            />
                                            <Label htmlFor='sem-all' className='cursor-not-allowed font-normal'>
                                                All
                                            </Label>
                                        </div>
                                        {filteredSemesters.map((sem) => (
                                            <div key={sem.amsE_Id} className='flex items-center space-x-2'>
                                                <Checkbox
                                                    id={`sem-${sem.amsE_Id}`}
                                                    checked={Boolean(sem.checkedsub)}
                                                    disabled
                                                    onCheckedChange={() => togchkbx(sem.amsE_Id)}
                                                />
                                                <Label htmlFor={`sem-${sem.amsE_Id}`} className='cursor-not-allowed font-normal'>
                                                    {sem.amsE_SEMName}
                                                </Label>
                                            </div>
                                        ))}
                                    </div>
                                    {submitted && isOptionsRequired() && (
                                        <div className='mt-1 text-destructive text-xs'>Please Select Atleast One checkbox</div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Search & Cancel Buttons */}
                    <div className='flex items-center justify-center gap-3'>
                        <Button type='submit' className='w-auto' disabled={getCategoriesMutation.isPending}>
                            <Search className='mr-2 h-4 w-4' />
                            {getCategoriesMutation.isPending ? 'Searching...' : 'Search'}
                        </Button>
                        {getSeatCategory.length === 0 && (
                            <Button type='button' variant='destructive' className='w-auto' onClick={clear}>
                                <X className='mr-2 h-4 w-4' />
                                Cancel
                            </Button>
                        )}
                    </div>

                    {/* Distribution Grid */}
                    <DistributionGrid
                        getSeatCategory={getSeatCategory}
                        submitted={submitted}
                        isSaving={saveMutation.isPending}
                        onOptionToggled={handleOptionToggled}
                        onSeatChange={handleSeatChange}
                        onCheckSeats={check_seats}
                        onSave={savedata}
                        onClear={clear}
                    />
                </form>
            </CollapsibleSection>

            {/* Seat Distribution List */}
            <SeatDistributionList getSeatsdetails={getSeatsdetails} presentCountgrid={presentCountgrid} itemsPerPage={itemsPerPage} />
        </div>
    );
}
