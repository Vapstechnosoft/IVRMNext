import HRAuthorisationClient from './_components/hr-authorisation-client';

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function HRAuthorisationPage({ searchParams }: { searchParams: SearchParams }) {
    const resolvedSearchParams = await searchParams;
    return <HRAuthorisationClient searchParams={resolvedSearchParams} />;
}
