export interface IClgMasterSubExam {
    emsE_Id: number;
    emsE_SubExamName: string;
    emsE_SubExamCode: string;
    emsE_SubExamOrder?: number;
    emsE_Order?: number;
    emsE_ActiveFlag?: boolean | number;
    [key: string]: any;
}

export interface IClgSubExamOrder {
    id: number;
    emsE_Id: number;
    emsE_SubExamName: string;
    emsE_SubExamCode: string;
    emsE_SubExamOrder: number;
    emsE_ActiveFlag?: boolean | number;
}

export interface ClgMasterSubExamFormData {
    emsE_Id: number;
    emsE_SubExamName: string;
    emsE_SubExamCode: string;
}

export interface IClgMasterSubExamApiResponse {
    getlist?: IClgMasterSubExam[];
    subexamlist?: IClgMasterSubExam[];
    mastersubexam?: IClgMasterSubExam[];
    editlist?: IClgMasterSubExam[];
    returnval?: boolean;
    returnduplicatestatus?: string;
    retrunMsg?: string;
    already_cnt?: boolean;
    emsE_Id?: number;
    status?: boolean;
    success?: boolean;
    message?: string;
    data?: any;
}
