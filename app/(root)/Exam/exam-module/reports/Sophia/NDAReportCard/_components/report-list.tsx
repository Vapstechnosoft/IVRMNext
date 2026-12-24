'use client';

export default function NDAReportCardView({ data }: { data: any }) {
    const toRows = (value: any) => (Array.isArray(value) ? value : Array.isArray(value?.$values) ? value.$values : []);
    const getStudentId = (student: any) =>
        student?.AMST_Id ?? student?.AMST_ID ?? student?.amsT_Id ?? student?.amsT_ID ?? student?.studentId;
    const report_list: any[] = [];
    const studentSource =
        [
            data?.getstudentdetails,
            data?.examwisedetailsnew,
            data?.student_list,
            data?.examwisedetails,
            data?.getstudentmarksdetails,
            data?.studentmarksdetails
        ]
            .map(toRows)
            .find((rows) => rows.length > 0) || [];

    if (studentSource && studentSource.length > 0) {
        studentSource.forEach((dev: any) => {
            const studentId = getStudentId(dev);
            if (studentId == null || !report_list.some((emp) => String(getStudentId(emp)) === String(studentId))) {
                report_list.push(dev);
            }
        });
    }

    /*
    if (report_list.length === 0) {
        report_list = [
            {
                AMST_Id: 0,
                AMST_FirstName: 'AADYA',
                AMST_MiddleName: '',
                AMST_LastName: 'SHENOY',
                AMST_AdmNo: '2024001',
                ASMCL_ClassName: 'IX',
                ASMC_SectionName: 'A',
                AMST_DOB: '2011-09-18',
                SPCCMH_HouseName: 'Lisette',
                TotalWorkingDays: 44,
                TotalSchoolDays: 47,
                Total_Percentage: 94
            }
        ];
    }
    */

    if (report_list.length === 0) return null;

    const examInfo = toRows(data?.examwisemarksprocess)[0] || studentSource[0] || {};
    const institution = toRows(data?.getinstitution)[0] || studentSource[0] || {};
    const examName = data?.selectedExamName || examInfo.emE_ExamName || examInfo.EME_ExamName || '';
    const classStrength = examInfo.classstrength || examInfo.ClassStrength || '';
    const Sectionstrength = examInfo.Sectionstrength || examInfo.sectionstrength || '';
    const markRows =
        [
            data?.examwisedetailsnew,
            data?.getstudentmarksdetails,
            data?.studentmarksdetails,
            data?.examwisedetails
        ]
            .map(toRows)
            .find((rows) => rows.length > 0) || [];
    const performanceData = toRows(data?.examwisemarksprocess1);
    const attendanceRows = toRows(data?.workAttendance);
    const fieldValue = (item: any, ...keys: string[]) => {
        for (const key of keys) {
            if (item?.[key] !== undefined && item?.[key] !== null && item?.[key] !== '') return item[key];
        }
        return '';
    };
    const getStudentRows = (rows: any[], student: any) => {
        const studentId = getStudentId(student);
        return rows.filter((row) => {
            const rowStudentId = getStudentId(row);
            return rowStudentId == null ? report_list.length === 1 : String(rowStudentId) === String(studentId);
        });
    };
    const getStudentMarks = (student: any) => getStudentRows(markRows, student);
    const getStudentPerformance = (student: any) => getStudentRows(performanceData, student);

    /*
    const getDummyMarks = () => [
        {
            ROWNUMBER: 1,
            ISMS_SubjectName: 'English Language',
            EYCES_MaxMarks: 20,
            EYCES_MinMarks: 8,
            ESTMPS_ObtainedMarks: 16,
            ESTMPS_ClassHighest: 20,
            ESTMPS_SectionHighest: 19,
            ESTMPS_ClassAverage: 15,
            ESTMPS_SectionAverage: 15,
            ESTMPS_ClassRank: 5,
            ESTMPS_SectionRank: 4,
            Percentile: 62
        },
        {
            ROWNUMBER: 2,
            ISMS_SubjectName: 'English Literature',
            EYCES_MaxMarks: 20,
            EYCES_MinMarks: 8,
            ESTMPS_ObtainedMarks: 19,
            ESTMPS_ClassHighest: 19,
            ESTMPS_SectionHighest: 19,
            ESTMPS_ClassAverage: 16,
            ESTMPS_SectionAverage: 16,
            ESTMPS_ClassRank: 1,
            ESTMPS_SectionRank: 1,
            Percentile: 95
        },
        {
            ROWNUMBER: 3,
            ISMS_SubjectName: 'Hindi 2',
            EYCES_MaxMarks: 20,
            EYCES_MinMarks: 8,
            ESTMPS_ObtainedMarks: 18,
            ESTMPS_ClassHighest: 20,
            ESTMPS_SectionHighest: 20,
            ESTMPS_ClassAverage: 13,
            ESTMPS_SectionAverage: 13,
            ESTMPS_ClassRank: 3,
            ESTMPS_SectionRank: 3,
            Percentile: 86
        },
        {
            ROWNUMBER: 4,
            ISMS_SubjectName: 'Mathematics',
            EYCES_MaxMarks: 20,
            EYCES_MinMarks: 8,
            ESTMPS_ObtainedMarks: 18,
            ESTMPS_ClassHighest: 20,
            ESTMPS_SectionHighest: 20,
            ESTMPS_ClassAverage: 14,
            ESTMPS_SectionAverage: 15,
            ESTMPS_ClassRank: 3,
            ESTMPS_SectionRank: 3,
            Percentile: 73
        },
        {
            ROWNUMBER: 5,
            ISMS_SubjectName: 'Physics',
            EYCES_MaxMarks: 20,
            EYCES_MinMarks: 8,
            ESTMPS_ObtainedMarks: 19,
            ESTMPS_ClassHighest: 20,
            ESTMPS_SectionHighest: 20,
            ESTMPS_ClassAverage: 16,
            ESTMPS_SectionAverage: 16,
            ESTMPS_ClassRank: 2,
            ESTMPS_SectionRank: 2,
            Percentile: 77
        },
        {
            ROWNUMBER: 6,
            ISMS_SubjectName: 'Chemistry',
            EYCES_MaxMarks: 20,
            EYCES_MinMarks: 8,
            ESTMPS_ObtainedMarks: 19,
            ESTMPS_ClassHighest: 20,
            ESTMPS_SectionHighest: 20,
            ESTMPS_ClassAverage: 15,
            ESTMPS_SectionAverage: 16,
            ESTMPS_ClassRank: 2,
            ESTMPS_SectionRank: 2,
            Percentile: 82
        },
        {
            ROWNUMBER: 7,
            ISMS_SubjectName: 'Biology',
            EYCES_MaxMarks: 20,
            EYCES_MinMarks: 8,
            ESTMPS_ObtainedMarks: 18,
            ESTMPS_ClassHighest: 20,
            ESTMPS_SectionHighest: 20,
            ESTMPS_ClassAverage: 16,
            ESTMPS_SectionAverage: 16,
            ESTMPS_ClassRank: 3,
            ESTMPS_SectionRank: 3,
            Percentile: 57
        },
        {
            ROWNUMBER: 8,
            ISMS_SubjectName: 'History & Civics',
            EYCES_MaxMarks: 20,
            EYCES_MinMarks: 8,
            ESTMPS_ObtainedMarks: 20,
            ESTMPS_ClassHighest: 20,
            ESTMPS_SectionHighest: 20,
            ESTMPS_ClassAverage: 16,
            ESTMPS_SectionAverage: 17,
            ESTMPS_ClassRank: 1,
            ESTMPS_SectionRank: 1,
            Percentile: 91
        },
        {
            ROWNUMBER: 9,
            ISMS_SubjectName: 'Geography',
            EYCES_MaxMarks: 20,
            EYCES_MinMarks: 8,
            ESTMPS_ObtainedMarks: 20,
            ESTMPS_ClassHighest: 20,
            ESTMPS_SectionHighest: 20,
            ESTMPS_ClassAverage: 18,
            ESTMPS_SectionAverage: 18,
            ESTMPS_ClassRank: 1,
            ESTMPS_SectionRank: 1,
            Percentile: 87
        },
        {
            ROWNUMBER: 10,
            ISMS_SubjectName: 'Computer Applications',
            EYCES_MaxMarks: 20,
            EYCES_MinMarks: 8,
            ESTMPS_ObtainedMarks: 20,
            ESTMPS_ClassHighest: 20,
            ESTMPS_SectionHighest: 20,
            ESTMPS_ClassAverage: 16,
            ESTMPS_SectionAverage: 17,
            ESTMPS_ClassRank: 1,
            ESTMPS_SectionRank: 1,
            Percentile: 88
        }
    ];
    */

    /*
    const dummyPerformance = [
        { exam: 'First Unit Test', marks: ['16/20', '19/20', '18/20', '18/20', '19/20', '19/20', '18/20', '20/20', '20/20', '20/20'] },
        { exam: 'Second Unit Test', marks: ['17/20', '17/20', '18/20', '12/20', '18/20', '19/20', '19/20', '20/20', '18/20', '19/20'] },
        {
            exam: 'Final Term Examination',
            marks: ['88/100', '91/100', '85/100', '86/100', '88/100', '94/100', '86/100', '94/100', '96/100', '95/100']
        },
        {
            exam: 'Mid Term Examination',
            marks: ['83/100', '93/100', '72/100', '93/100', '93/100', '94/100', '79/100', '97/100', '93/100', '91/100']
        }
    ];
    */

    const subjectsShort = Array.from(
        new Set(
            [...performanceData, ...markRows]
                .map((row: any) =>
                    fieldValue(row, 'TTMSUAB_Abbreviation', 'ISMS_SubjectName', 'ismS_SubjectName', 'subjectName')
                )
                .filter(Boolean)
        )
    );

    return (
        <div style={{ backgroundColor: '#fff' }}>
            <link href='https://fonts.googleapis.com/css2?family=Great+Vibes&display=swap' rel='stylesheet' />
            <style>{`
                @media print {
                    @page { size: A4; margin: 10mm; }
                    html, body { visibility: hidden !important; background: #ffffff !important; }
                    #nda-print-area, #nda-print-area * { visibility: visible !important; }
                    #nda-print-area { position: absolute; left: 0; top: 0; width: 100%; }
                    .no-print { display: none !important; }
                    .page-break { page-break-after: always; }
                    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                }
                #nda-print-area {
                    font-family: Arial, sans-serif;
                    font-size: 11px;
                    line-height: 1.2;
                    color: #000;
                    width: 100%;
                }
                .school-name {
                    font-family: 'Great Vibes', cursive;
                    font-size: 48px;
                    color: #000;
                    margin: 0;
                    padding: 0;
                }
                .school-address {
                    font-size: 14px;
                    font-weight: 500;
                }
                .tablecustom {
                    width: 100%;
                    border-collapse: collapse !important;
                    border: 1.5px solid black !important;
                }
                .tablecustom td, .tablecustom th {
                    border: 1px solid black !important;
                    padding: 4px 2px;
                    text-align: center;
                }
                .text-bold { font-weight: bold; }
                .text-left { text-align: left !important; padding-left: 5px !important; }
                .bg-light { background-color: #fff; }
                .header-info-table {
                    width: 100%;
                    border-collapse: collapse;
                    border: 1.5px solid black;
                    margin-bottom: 5px;
                }
                .header-info-table td {
                    padding: 2px 5px;
                    border: none;
                    font-size: 11px;
                }
            `}</style>

            <div id='nda-print-area'>
                {report_list.map((report, index) => {
                    const studentId = getStudentId(report);
                    const studentMarks = getStudentMarks(report);
                    const studentPerformance = getStudentPerformance(report);
                    const studentAttendance =
                        attendanceRows.find((row: any) => String(getStudentId(row)) === String(studentId)) || {};
                    const performanceRows =
                        studentPerformance.length > 0
                            ? studentPerformance
                            : studentMarks.map((mark: any) => ({
                                  ...mark,
                                  EME_ExamName: examName,
                                  TTMSUAB_Abbreviation: fieldValue(
                                      mark,
                                      'TTMSUAB_Abbreviation',
                                      'ISMS_SubjectName',
                                      'ismS_SubjectName',
                                      'subjectName'
                                  )
                              }));
                    const performanceExams = Array.from(
                        new Set(performanceRows.map((row: any) => fieldValue(row, 'EME_ExamName', 'emE_ExamName')).filter(Boolean))
                    );
                    const totalSummary =
                        toRows(data?.studentwise_total).find((row: any) => String(getStudentId(row)) === String(studentId)) || {};
                    const countableMarks = studentMarks.filter((mark: any) => {
                        const subjectGroup = String(fieldValue(mark, 'SUBJECTGROUP', 'subjectgroup', 'subjectGroupName')).toUpperCase();
                        return subjectGroup !== 'GROUPNAME' && subjectGroup !== 'AVERAGE';
                    });
                    const totalMax =
                        fieldValue(totalSummary, 'MaxMarks_Total', 'maxMarks_Total') ||
                        fieldValue(report, 'estmP_TotalMaxMarks') ||
                        countableMarks.reduce(
                            (sum: number, mark: any) => sum + Number(fieldValue(mark, 'EYCES_MaxMarks', 'eyceS_MaxMarks') || 0),
                            0
                        );
                    const totalMin =
                        fieldValue(totalSummary, 'MinMarks_Total', 'minMarks_Total') ||
                        fieldValue(report, 'stu_Grandmin_Marks', 'estmpS_Marks_Min') ||
                        countableMarks.reduce((sum: number, mark: any) => sum + Number(fieldValue(mark, 'EYCES_MinMarks', 'eyceS_MinMarks') || 0), 0);
                    const totalObtained =
                        fieldValue(totalSummary, 'ObtainedMarks_Total', 'obtainedMarks_Total') ||
                        fieldValue(report, 'estmP_TotalObtMarks', 'estmpS_Marks_Total') ||
                        countableMarks.reduce(
                            (sum: number, mark: any) => sum + Number(fieldValue(mark, 'ESTMPS_ObtainedMarks', 'estmpS_ObtainedMarks') || 0),
                            0
                        );
                    const percentage =
                        fieldValue(totalSummary, 'Percentage', 'percentage') ||
                        fieldValue(report, 'estmP_Percentage') ||
                        fieldValue(report, 'Total_Percentage', 'Percentage') ||
                        (Number(totalMax) > 0 ? Math.round((Number(totalObtained) / Number(totalMax)) * 100) : '');
                    const attendanceDays =
                        fieldValue(studentAttendance, 'totalWorkingDays', 'TotalWorkingDays') ||
                        fieldValue(report, 'TotalWorkingDays', 'totalWorkingDays', 'asA_Class_Attended') ||
                        '0';
                    const schoolDays =
                        fieldValue(studentAttendance, 'totalSchoolDays', 'TotalSchoolDays') ||
                        fieldValue(report, 'TotalSchoolDays', 'totalSchoolDays', 'asA_ClassHeld') ||
                        '0';
                    const attendancePercentage =
                        fieldValue(studentAttendance, 'total_Percentage', 'Total_Percentage', 'attendancePercentage') ||
                        fieldValue(report, 'Total_Percentage', 'attendancePercentage') ||
                        '0';
                    return (
                        <div
                            key={studentId || index}
                            className={index < report_list.length - 1 ? 'page-break' : ''}
                            style={{ padding: '20px' }}>
                            {/* School Header */}
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px' }}>
                                {fieldValue(institution, 'mI_Logo', 'MI_Logo', 'logo') && <div style={{ marginRight: '20px' }}>
                                    <div
                                        style={{
                                            width: '100px',
                                            height: '100px',
                                            borderRadius: '50%',
                                            border: '1px solid black',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center'
                                        }}>
                                        <img
                                            src={fieldValue(institution, 'mI_Logo', 'MI_Logo', 'logo')}
                                            alt={fieldValue(institution, 'mI_Name', 'MI_Name') || 'Institution Logo'}
                                            style={{ width: '80%', height: '80%', borderRadius: '50%' }}
                                        />
                                    </div>
                                </div>}
                                <div style={{ textAlign: 'center' }}>
                                    <h1 className='school-name'>{fieldValue(institution, 'mI_Name', 'MI_Name')}</h1>
                                    <p className='school-address'>
                                        {[institution.mI_Address1, institution.mI_Address2, institution.mI_Address3].filter(Boolean).join(', ')}
                                    </p>
                                    <p className='school-address'>
                                        {[institution.mI_Pincode, institution.mI_PhoneNo].filter(Boolean).join(' ')}
                                    </p>
                                </div>
                            </div>

                            <div
                                style={{
                                    display: 'flex',
                                    justifyContent: 'center',
                                    position: 'relative',
                                    marginBottom: '5px',
                                    fontWeight: 'bold',
                                    fontSize: '13px'
                                }}>
                                <div className='text-center'>{examName}</div>
                                <div style={{ position: 'absolute', right: 0 }}>
                                    {data.selectedAcademicYear || data.asmaY_Year || data.ASMAY_Year || ''}
                                </div>
                            </div>

                            <table className='header-info-table'>
                                <tbody>
                                    <tr>
                                        <td style={{ width: '120px' }}>Name</td>
                                        <td style={{ width: '250px' }}>
                                            :{' '}
                                            <span className='text-bold'>
                                                {fieldValue(report, 'studentName', 'StudentName') ||
                                                    [
                                                        fieldValue(report, 'AMST_FirstName', 'amsT_FirstName'),
                                                        fieldValue(report, 'AMST_MiddleName', 'amsT_MiddleName'),
                                                        fieldValue(report, 'AMST_LastName', 'amsT_LastName')
                                                    ]
                                                        .filter(Boolean)
                                                        .join(' ')}
                                            </span>
                                        </td>
                                        <td style={{ width: '150px' }}>Standard Strength</td>
                                        <td>: {classStrength || ''}</td>
                                    </tr>
                                    <tr>
                                        <td>Class & Division</td>
                                        <td>
                                            :{' '}
                                            <span className='text-bold'>
                                                {fieldValue(report, 'ASMCL_ClassName', 'asmcL_ClassName', 'className')}{' '}
                                                {fieldValue(report, 'ASMC_SectionName', 'asmC_SectionName', 'sectionName')}
                                            </span>
                                        </td>
                                        <td>Division Strength</td>
                                        <td>: {Sectionstrength || ''}</td>
                                    </tr>
                                    <tr>
                                        <td>Date of Birth</td>
                                        <td>
                                            :{' '}
                                            <span className='text-bold'>
                                                {fieldValue(report, 'AMST_DOB', 'amsT_DOB')
                                                    ? new Date(fieldValue(report, 'AMST_DOB', 'amsT_DOB'))
                                                          .toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                                                          .replace(/ /g, '-')
                                                    : ''}
                                            </span>
                                        </td>
                                        <td>Attendance</td>
                                        <td>: {attendanceDays}/{schoolDays}</td>
                                    </tr>
                                    <tr>
                                        <td>Student House</td>
                                        <td>
                                            : <span className='text-bold'>{fieldValue(report, 'SPCCMH_HouseName', 'spccmH_HouseName', 'houseName')}</span>
                                        </td>
                                        <td>Attendance %</td>
                                        <td>: {attendancePercentage}</td>
                                    </tr>
                                </tbody>
                            </table>

                            <table className='tablecustom'>
                                <thead>
                                    <tr className='bg-light text-bold'>
                                        <th rowSpan={2} style={{ width: '35px' }}>
                                            Sl.No
                                        </th>
                                        <th rowSpan={2} style={{ width: '220px' }}>
                                            Subjects
                                        </th>
                                        <th colSpan={3}>Marks</th>
                                        <th colSpan={2}>Highest</th>
                                        <th colSpan={2}>Average</th>
                                        <th colSpan={2}>Position</th>
                                        <th rowSpan={2} style={{ width: '70px' }}>
                                            Percentile
                                        </th>
                                        <th rowSpan={2} style={{ width: '100px' }}>
                                            Remarks
                                        </th>
                                    </tr>
                                    <tr className='bg-light text-bold'>
                                        <th style={{ width: '35px' }}>Max</th>
                                        <th style={{ width: '35px' }}>Min</th>
                                        <th style={{ width: '45px' }}>Obtained</th>
                                        <th style={{ width: '35px' }}>Std.</th>
                                        <th style={{ width: '35px' }}>Div.</th>
                                        <th style={{ width: '35px' }}>Std.</th>
                                        <th style={{ width: '35px' }}>Div.</th>
                                        <th style={{ width: '35px' }}>Std.</th>
                                        <th style={{ width: '35px' }}>Div.</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {studentMarks.map((m, i) => (
                                        <tr key={i} style={{ height: '22px' }}>
                                            <td className='text-bold'>{fieldValue(m, 'ROWNUMBER', 'rownumber', 'rownumbeR1', 'rowNo1') || i + 1}</td>
                                            <td className='text-left text-bold' style={{ fontSize: '11px' }}>
                                                {fieldValue(m, 'ISMS_SubjectName', 'ismS_SubjectName', 'subjectName')}
                                            </td>
                                            <td>{fieldValue(m, 'EYCES_MaxMarks', 'eyceS_MaxMarks')}</td>
                                            <td>{fieldValue(m, 'EYCES_MinMarks', 'eyceS_MinMarks')}</td>
                                            <td className='text-bold'>{fieldValue(m, 'ESTMPS_ObtainedMarks', 'estmpS_ObtainedMarks')}</td>
                                            <td>{fieldValue(m, 'ESTMPS_ClassHighest', 'estmpS_ClassHighest', 'classHighest')}</td>
                                            <td>{fieldValue(m, 'ESTMPS_SectionHighest', 'estmpS_SectionHighest', 'sectionHighest')}</td>
                                            <td>{fieldValue(m, 'ESTMPS_ClassAverage', 'estmpS_ClassAverage', 'classAverage')}</td>
                                            <td>{fieldValue(m, 'ESTMPS_SectionAverage', 'estmpS_SectionAverage', 'sectionAverage')}</td>
                                            <td>{fieldValue(m, 'ESTMPS_ClassRank', 'estmpS_ClassRank', 'ESTMP_ClassRank')}</td>
                                            <td>{fieldValue(m, 'ESTMPS_SectionRank', 'estmpS_SectionRank', 'ESTMP_SectionRank')}</td>
                                            <td>{fieldValue(m, 'Percentile', 'percentile')}</td>
                                            <td>{fieldValue(m, 'emgD_Remarks', 'emgD_Remarks1')}</td>
                                        </tr>
                                    ))}
                                    <tr className='text-bold' style={{ height: '30px' }}>
                                        <td colSpan={2} className='text-right' style={{ paddingRight: '15px' }}>
                                            TOTAL
                                        </td>
                                        <td>{totalMax}</td>
                                        <td>{totalMin}</td>
                                        <td className='text-bold'>{totalObtained}</td>
                                        <td colSpan={8} className='text-left' style={{ paddingLeft: '20px' }}>
                                            Percentage : {percentage} &emsp;&emsp;&emsp; Std.Position :{' '}
                                            {fieldValue(totalSummary, 'ClassRank', 'ESTMP_ClassRank', 'estmP_ClassRank') ||
                                                fieldValue(countableMarks[0], 'estmP_ClassRank', 'ESTMP_ClassRank', 'ESTMPS_ClassRank')}
                                            &emsp;&emsp;&emsp; Div.Position :{' '}
                                            {fieldValue(totalSummary, 'SectionRank', 'ESTMP_SectionRank', 'estmP_SectionRank') ||
                                                fieldValue(countableMarks[0], 'estmP_SectionRank', 'ESTMP_SectionRank', 'ESTMPS_SectionRank')}
                                        </td>
                                    </tr>
                                    {/* Bottom blank area within table - spanned to remove internal lines */}
                                    <tr style={{ height: '120px' }}>
                                        <td colSpan={13} />
                                    </tr>
                                </tbody>
                            </table>

                            <div
                                style={{
                                    textAlign: 'center',
                                    fontWeight: 'bold',
                                    fontSize: '12px',
                                    marginTop: '15px',
                                    marginBottom: '5px'
                                }}>
                                PERFORMANCE OF THE YEAR
                            </div>
                            <table className='tablecustom'>
                                <thead>
                                    <tr className='text-bold' style={{ height: '35px' }}>
                                        <th style={{ width: '35px' }}>Sl.No</th>
                                        <th style={{ width: '140px' }}>Examination</th>
                                        {subjectsShort.map((s, i) => (
                                            <th key={i} style={{ fontSize: '8px', padding: '1px' }}>
                                                {s}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {performanceExams.map((exam, i) => (
                                        <tr key={i} style={{ height: '20px' }}>
                                            <td>{i + 1}</td>
                                            <td className='text-left'>{exam}</td>
                                            {subjectsShort.map((subject, j) => {
                                                const mark = performanceRows.find(
                                                    (row: any) =>
                                                        (fieldValue(row, 'EME_ExamName', 'emE_ExamName') || examName) === exam &&
                                                        fieldValue(
                                                            row,
                                                            'TTMSUAB_Abbreviation',
                                                            'ISMS_SubjectName',
                                                            'ismS_SubjectName',
                                                            'subjectName'
                                                        ) === subject
                                                );
                                                return (
                                                    <td key={j} style={{ fontSize: '9px' }}>
                                                        {mark
                                                            ? `${fieldValue(mark, 'ESTMPS_ObtainedMarks', 'estmpS_ObtainedMarks')}/${fieldValue(mark, 'ESTMPS_MaxMarks', 'estmpS_MaxMarks', 'EYCES_MaxMarks', 'eyceS_MaxMarks')}`
                                                            : ''}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                            <div style={{ marginTop: '5px', border: '1px solid black', padding: '5px', height: '50px', fontSize: '10px' }}>
                                <span className='text-bold'>Teacher&apos;s Remarks :</span>
                            </div>

                            <div
                                style={{
                                    marginTop: '10px',
                                    border: '1px solid black',
                                    height: '80px',
                                    display: 'flex',
                                    alignItems: 'flex-end',
                                    paddingBottom: '10px'
                                }}>
                                <div style={{ flex: 1, textAlign: 'center', fontWeight: 'bold', fontSize: '11px' }}>CLASS TEACHER</div>
                                <div style={{ flex: 1, textAlign: 'center', fontWeight: 'bold', fontSize: '11px' }}>PRINCIPAL</div>
                                <div style={{ flex: 1, textAlign: 'center', fontWeight: 'bold', fontSize: '11px' }}>PARENT</div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
