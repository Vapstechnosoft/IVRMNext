'use client';
import * as React from 'react';

import { TooltipProvider } from '@/components/ui/tooltip';
import {
    INACTIVITY_TIMEOUT_MS,
    LAST_ACTIVITY_STORAGE_KEY,
    isAuthOrPublicPath,
    isInactivityExpired,
    logoutToLoginPage
} from '@/lib/session-logout';
import { MutationCache, QueryCache, QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { SessionProvider, type SessionProviderProps, getSession, useSession } from 'next-auth/react';
import { ThemeProvider as NextThemesProvider } from 'next-themes';
import { usePathname } from 'next/navigation';
import { NuqsAdapter } from 'nuqs/adapters/next/app';

interface ProvidersProps {
    children: React.ReactNode;
    session: SessionProviderProps['session'];
}

const ACTIVITY_EVENTS: Array<keyof WindowEventMap> = [
    'mousemove',
    'mousedown',
    'click',
    'keydown',
    'scroll',
    'touchstart',
    'wheel'
];
const ACTIVITY_THROTTLE_MS = 500;

async function verifyClientSessionOnFailure(queryClient: QueryClient) {
    if (typeof window === 'undefined') return;
    if (isAuthOrPublicPath(window.location.pathname)) return;
    if (sessionStorage.getItem('isLoggedIn') !== 'true') return;

    if (isInactivityExpired()) {
        await logoutToLoginPage(true, () => {
            queryClient.cancelQueries();
            queryClient.clear();
        });
        return;
    }

    const currentSession = await getSession();
    const isExpired = Boolean(
        currentSession?.expires_at && Math.round(Date.now() / 1000) >= Number(currentSession.expires_at)
    );
    if (!currentSession || isExpired) {
        await logoutToLoginPage(true, () => {
            queryClient.cancelQueries();
            queryClient.clear();
        });
    }
}

function SessionGuard({ initialSession }: { initialSession: SessionProviderProps['session'] }) {
    const pathname = usePathname();
    const queryClient = useQueryClient();
    const { data: clientSession, status } = useSession();
    const wasAuthenticatedRef = React.useRef(Boolean(initialSession));

    const handleExpire = React.useCallback(() => {
        logoutToLoginPage(true, () => {
            queryClient.cancelQueries();
            queryClient.clear();
        });
    }, [queryClient]);

    React.useEffect(() => {
        if (status === 'authenticated' && clientSession) {
            wasAuthenticatedRef.current = true;
            try {
                sessionStorage.setItem('isLoggedIn', 'true');
                localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(Date.now()));
            } catch {
                // Ignore storage errors
            }
        }
    }, [status, clientSession]);

    React.useEffect(() => {
        if (!pathname || isAuthOrPublicPath(pathname)) return;

        const hasStoredLogin = typeof window !== 'undefined' && sessionStorage.getItem('isLoggedIn') === 'true';
        if (status === 'unauthenticated' && (wasAuthenticatedRef.current || hasStoredLogin)) {
            handleExpire();
            return;
        }

        const activeSession = clientSession ?? initialSession;
        const isAuthenticated = status === 'authenticated' || Boolean(activeSession);
        if (!isAuthenticated) return;

        let inactivityTimer: ReturnType<typeof setTimeout> | undefined;
        let lastRecordedAt = Date.now();

        try {
            const storedRaw = localStorage.getItem(LAST_ACTIVITY_STORAGE_KEY);
            const storedAt = storedRaw ? Number(storedRaw) : 0;
            // Only preserve stored timestamp if within timeout window; otherwise start fresh on login/mount
            if (storedAt > 0 && lastRecordedAt - storedAt < INACTIVITY_TIMEOUT_MS) {
                lastRecordedAt = storedAt;
            } else {
                localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(lastRecordedAt));
            }
        } catch {
            // Ignore storage errors
        }

        const scheduleInactivityCheck = (baseTime: number) => {
            if (inactivityTimer) clearTimeout(inactivityTimer);
            const elapsed = Date.now() - baseTime;
            if (elapsed >= INACTIVITY_TIMEOUT_MS) {
                handleExpire();
                return;
            }
            inactivityTimer = setTimeout(() => {
                let latestAt = lastRecordedAt;
                try {
                    const stored = Number(localStorage.getItem(LAST_ACTIVITY_STORAGE_KEY) || 0);
                    if (stored > latestAt) latestAt = stored;
                } catch {
                    // Ignore storage errors
                }
                if (Date.now() - latestAt >= INACTIVITY_TIMEOUT_MS) {
                    handleExpire();
                } else {
                    lastRecordedAt = latestAt;
                    scheduleInactivityCheck(latestAt);
                }
            }, INACTIVITY_TIMEOUT_MS - elapsed);
        };

        const recordActivity = (event?: Event) => {
            const now = Date.now();
            const isHighFrequency = event?.type === 'mousemove' || event?.type === 'scroll' || event?.type === 'wheel';
            if (isHighFrequency && now - lastRecordedAt < ACTIVITY_THROTTLE_MS) {
                return;
            }
            lastRecordedAt = now;
            try {
                localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(now));
            } catch {
                // Ignore storage errors
            }
            scheduleInactivityCheck(now);
        };

        const handleVisibilityOrFocus = () => {
            if (document.visibilityState === 'visible') {
                let latestAt = lastRecordedAt;
                try {
                    const stored = Number(localStorage.getItem(LAST_ACTIVITY_STORAGE_KEY) || 0);
                    if (stored > latestAt) latestAt = stored;
                } catch {
                    // Ignore storage errors
                }
                lastRecordedAt = latestAt;
                scheduleInactivityCheck(latestAt);
            }
        };

        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === LAST_ACTIVITY_STORAGE_KEY) {
                if (e.newValue === null) {
                    handleExpire();
                    return;
                }
                const nextAt = Number(e.newValue);
                if (!Number.isNaN(nextAt) && nextAt > lastRecordedAt) {
                    lastRecordedAt = nextAt;
                    scheduleInactivityCheck(nextAt);
                }
            }
        };

        scheduleInactivityCheck(lastRecordedAt);

        for (const eventName of ACTIVITY_EVENTS) {
            window.addEventListener(eventName, recordActivity, { passive: true, capture: true });
        }
        window.addEventListener('focus', handleVisibilityOrFocus);
        window.addEventListener('storage', handleStorageChange);
        document.addEventListener('visibilitychange', handleVisibilityOrFocus);

        return () => {
            if (inactivityTimer) clearTimeout(inactivityTimer);
            for (const eventName of ACTIVITY_EVENTS) {
                window.removeEventListener(eventName, recordActivity, { capture: true });
            }
            window.removeEventListener('focus', handleVisibilityOrFocus);
            window.removeEventListener('storage', handleStorageChange);
            document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
        };
    }, [pathname, status, clientSession, initialSession, handleExpire]);

    return null;
}

export default function Providers({ children, session }: ProvidersProps) {
    const [queryClient] = React.useState(() => {
        const client = new QueryClient({
            queryCache: new QueryCache({
                onError: () => {
                    verifyClientSessionOnFailure(client);
                },
                onSuccess: (data) => {
                    if (data && typeof data === 'object' && (data as any).success === false) {
                        verifyClientSessionOnFailure(client);
                    }
                }
            }),
            mutationCache: new MutationCache({
                onError: () => {
                    verifyClientSessionOnFailure(client);
                },
                onSuccess: (data) => {
                    if (data && typeof data === 'object' && (data as any).success === false) {
                        verifyClientSessionOnFailure(client);
                    }
                }
            }),
            defaultOptions: {
                queries: {
                    refetchOnWindowFocus: false, // Prevent automatic refetch on window focus
                    staleTime: 5 * 60 * 1000, // 5 minutes - data stays fresh longer
                    gcTime: 10 * 60 * 1000, // 10 minutes - cache time (formerly cacheTime)
                    retry: 2,
                    refetchOnMount: false, // Don't refetch on component mount if data exists
                    refetchOnReconnect: false // Don't refetch on reconnect
                }
            }
        });
        return client;
    });
    return (
        <NextThemesProvider attribute='class' defaultTheme='light' enableSystem={false} disableTransitionOnChange>
            <QueryClientProvider client={queryClient}>
                <SessionProvider
                    session={session}
                    // Reduce session polling - only refetch when tab is focused and 5 minutes have passed
                    refetchInterval={5 * 60} // 5 minutes in seconds
                    refetchOnWindowFocus={false} // Don't refetch session on every window focus
                >
                    <SessionGuard initialSession={session} />
                    <TooltipProvider delayDuration={0}>
                        <NuqsAdapter>{children}</NuqsAdapter>
                    </TooltipProvider>
                </SessionProvider>
            </QueryClientProvider>
        </NextThemesProvider>
    );
}
