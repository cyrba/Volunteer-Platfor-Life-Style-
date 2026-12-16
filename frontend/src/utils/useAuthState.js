import { useEffect, useState } from 'react';

const INITIAL_AUTH_STATE = {
    profile: null,
    isOrganizer: false,
    status: 'checking',
};

export function useAuthState(authPromise) {
    const [auth, setAuth] = useState(INITIAL_AUTH_STATE);

    useEffect(() => {
        if (!authPromise) return undefined;

        let cancelled = false;

        authPromise.then(result => {
            if (!cancelled) {
                setAuth(result ?? INITIAL_AUTH_STATE);
            }
        });

        return () => {
            cancelled = true;
        };
    }, [authPromise]);

    return auth;
}
