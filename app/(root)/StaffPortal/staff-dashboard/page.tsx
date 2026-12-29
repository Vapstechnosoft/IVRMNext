'use client';

import { Skeleton } from '@/components/ui/skeleton';
import { useStaffDashboard, useStaffDashboardPart1 } from '@/hooks/staff-portal/useStaffDashboard';
import { Bell, Book, Box, Calendar, Clock, FileText, ShoppingCart, User, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CalendarWidget } from './_components/calendar-widget';
import {
    AssetListModal,
    BookListModal,
    EventsModal,
    MedicalRecordModal,
    NoticeBoardModal,
    PhotoUploadModal,
    ProfileModal,
    PurchaseListModal,
    TimeTableModal
} from './_components/dashboard-modals';
import { StaffDashboardWidget } from './_components/staff-dashboard-widget';

export default function StaffDashboardPage() {
    const router = useRouter();
    const { data: dashboard, isLoading } = useStaffDashboard();
    const { data: dashboardPart1, isLoading: isLoadingPart1 } = useStaffDashboardPart1();
    console.log('dashboardPart1', dashboardPart1);
    console.log('dashboard', dashboard);
    const [modals, setModals] = useState({
        profile: false,
        notice: false,
        events: false,
        assets: false,
        purchase: false,
        books: false,
        medical: false,
        timetable: false,
        upload: false
    });

    const toggleModal = (key: keyof typeof modals, val: boolean) => {
        setModals((prev) => ({ ...prev, [key]: val }));
    };

    if (isLoading || isLoadingPart1) {
        return (
            <div className='grid auto-rows-fr grid-cols-1 gap-8 p-8 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'>
                {Array.from({ length: 9 }).map((_, i) => (
                    <Skeleton key={i} className='h-[200px] w-full rounded-[2.5rem] shadow-sm' />
                ))}
            </div>
        );
    }

    const basicDetails = dashboard?.filldepartment?.[0];
    const profileStatus = dashboard?.empProfile?.[0];
    console.log('basicDetails', basicDetails);
    console.log('profileStatus', profileStatus);
    const isTeaching = dashboardPart1?.hrmE_TechNonTeachingFlg === 'Teaching';
    const books = dashboardPart1?.bookList ?? dashboard?.booklist ?? [];
    const totalPeriods = dashboard?.tT_final_generation?.reduce((total, item) => total + item.periodCount, 0) ?? 0;
    const medicalRecordCount = dashboard?.medicalCount?.reduce((total, item) => total + item.CountofRecordFiles, 0) ?? 0;
    const hasMedicalRecords = (dashboard?.medicalCount?.length ?? 0) > 0;
    const today = new Date();
    const currentAcademicYearId =
        dashboardPart1?.yearlist?.find((year) => {
            if (!year.asmaY_From_Date || !year.asmaY_To_Date) return false;
            const startDate = new Date(year.asmaY_From_Date);
            const endDate = new Date(year.asmaY_To_Date);
            endDate.setHours(23, 59, 59, 999);
            return startDate <= today && today <= endDate;
        })?.asmaY_Id ?? 0;
    const employeeId = dashboardPart1?.hrmE_Id ?? basicDetails?.hrmE_Id ?? 0;

    return (
        <div className='min-h-screen bg-slate-50/50 p-8 dark:bg-zinc-950/50'>
            <div className='mx-auto max-w-[1600px]'>
                <header className='mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end'>
                    <div>
                        <h1 className='mb-2 font-black text-3xl text-slate-900 uppercase tracking-tight dark:text-white'>
                            EMPLOYEE <span className='text-primary italic'>DASHBOARD</span>
                        </h1>
                        <p className='font-medium text-slate-500 dark:text-slate-400'>
                            Welcome back,{' '}
                            <span className='font-bold text-slate-900 dark:text-slate-100'>
                                {basicDetails?.hrmE_EmployeeFirstName || 'Employee'}
                            </span>
                            !
                            Here's what's happening today.
                        </p>
                    </div>
                </header>

                <div className='grid auto-rows-fr grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'>
                    {/* 1. Employee Profile */}
                    <StaffDashboardWidget
                        
                        icon={<User />}
                        colorClass='bg-gradient-to-br from-[#00c0ef] to-[#0073b7]'
                        footerText='Profile'
                        onViewClick={() => toggleModal('profile', true)}>
                        <p className='font-bold text-[#3a5999] text-sm'>{basicDetails?.hrmE_EmployeeFirstName}</p>
                    </StaffDashboardWidget>

                    {/* 2. Notice Board */}
                    <StaffDashboardWidget
                        
                        icon={<Bell />}
                        colorClass='bg-gradient-to-br from-[#605ca8] to-[#4b4789]'
                        footerText='View Notice Board'
                        onViewClick={() => toggleModal('notice', true)}>
                        <p className='font-bold text-[#3a5999] text-base'>NOTICE BOARD</p>
                    </StaffDashboardWidget>

                    {/* 3. Calendar of Events */}
                    <StaffDashboardWidget
                        title='EVENTS'
                        icon={<Calendar />}
                        colorClass='bg-gradient-to-br from-[#00a65a] to-[#00733e]'
                        footerText='View Calendar of Events'
                        onViewClick={() => toggleModal('events', true)}>
                    </StaffDashboardWidget>

                    {/* 4. Asset List */}
                    <StaffDashboardWidget
                        
                        icon={<Box />}
                        colorClass='bg-gradient-to-br from-[#f39c12] to-[#db8b0b]'
                        footerText='View Asset List'
                        onViewClick={() => toggleModal('assets', true)}>
                        <p className='font-bold text-[#3a5999] text-base'>
                            TOTAL ASSET : {dashboardPart1?.assetlist?.length ?? dashboard?.assetcount ?? 0}
                        </p>
                    </StaffDashboardWidget>

                    {/* 5. Purchase List */}
                    <StaffDashboardWidget
                        
                        icon={<ShoppingCart />}
                        colorClass='bg-gradient-to-br from-[#ff851b] to-[#e67000]'
                        footerText='View Purchase List'
                        onViewClick={() => toggleModal('purchase', true)}>
                        <p className='font-bold text-[#3a5999] text-base'>
                            TOTAL PURCHASE : {dashboardPart1?.purchaselist?.length ?? dashboard?.purchasecount ?? 0}
                        </p>
                    </StaffDashboardWidget>

                    {/* 6. Time Table */}
                    <StaffDashboardWidget
                        
                        icon={<Clock />}
                        colorClass='bg-gradient-to-br from-[#dd4b39] to-[#c23321]'
                        footerText='Time Table'
                        onViewClick={() => router.push('/StaffPortal/timetable')}>
                        <p className='font-bold text-[#3a5999] text-base'>TOTAL PERIODS : {totalPeriods}</p>
                    </StaffDashboardWidget>

                    {/* 7. Student Count (Conditional) */}
                    {isTeaching && (
                        <StaffDashboardWidget
                            
                            icon={<Users />}
                            colorClass='bg-gradient-to-br from-[#00c0ef] to-[#0073b7]'
                            footerText='Student Details'>
                            <p className='font-bold text-[#3a5999] text-base'>TOTAL STUDENTS : {dashboard?.studentcount || 0}</p>
                        </StaffDashboardWidget>
                    )}

                    {/* 8. Book List */}
                    {isTeaching && (
                        <StaffDashboardWidget
                            
                            icon={<Book />}
                            colorClass='bg-gradient-to-br from-[#605ca8] to-[#4b4789]'
                            footerText='View Book List'
                            onViewClick={() => toggleModal('books', true)}>
                            <p className='font-bold text-[#3a5999] text-base'>TOTAL BOOK : {books.length}</p>
                        </StaffDashboardWidget>
                    )}

                    {/* 9. Medical PDF List */}
                    {hasMedicalRecords && (
                        <StaffDashboardWidget
                            
                            icon={<FileText />}
                            colorClass='bg-gradient-to-br from-[#001f3f] to-[#000e1f]'
                            footerText='Medical Pdf List'
                            onViewClick={() => toggleModal('medical', true)}>
                            <p className='font-bold text-[#3a5999] text-base'>TOTAL PDF : {medicalRecordCount}</p>
                        </StaffDashboardWidget>
                    )}
                </div>

                {/* Calendar of Events Section */}
                <div className='mt-10'>
                    <CalendarWidget events={dashboard?.calenderlist || []} />
                </div>
            </div>

            {/* Modals */}
            <ProfileModal
                open={modals.profile}
                onOpenChange={(v) => toggleModal('profile', v)}
                empData={basicDetails}
                profileStatus={profileStatus}
                email={dashboard?.email?.[0]?.hrmE_EmailId}
                mobile={dashboard?.mobile?.[0]?.hrmE_MobileNo}
                onPhotoUpload={() => {
                    toggleModal('profile', false);
                    toggleModal('upload', true);
                }}
            />

            <NoticeBoardModal
                open={modals.notice}
                onOpenChange={(v) => toggleModal('notice', v)}
                years={dashboardPart1?.yearlist || []}
                initialYear={currentAcademicYearId}
            />

            <EventsModal open={modals.events} onOpenChange={(v) => toggleModal('events', v)} />

            <AssetListModal open={modals.assets} onOpenChange={(v) => toggleModal('assets', v)} />

            <PurchaseListModal open={modals.purchase} onOpenChange={(v) => toggleModal('purchase', v)} />

            <BookListModal open={modals.books} onOpenChange={(v) => toggleModal('books', v)} books={books} />

            <MedicalRecordModal
                open={modals.medical}
                onOpenChange={(v) => toggleModal('medical', v)}
                empId={profileStatus?.hrmE_Id || employeeId}
            />

            <TimeTableModal
                open={modals.timetable}
                onOpenChange={(v) => toggleModal('timetable', v)}
                timetable={dashboard?.tT_final_generation || []}
                days={dashboard?.allperiods || []}
            />

            <PhotoUploadModal
                open={modals.upload}
                onOpenChange={(v) => toggleModal('upload', v)}
                empId={profileStatus?.hrmE_Id || employeeId}
            />
        </div>
    );
}
