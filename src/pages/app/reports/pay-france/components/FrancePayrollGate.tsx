import AppContext from '@/pages/app/context';
import { Alert, Spin } from 'antd';
import React, { useContext, useEffect, useState } from 'react';
import { fetchFranceAccess } from '../api';

const FrancePayrollGate: React.FC = ({ children }) => {
    const { state: { activeDepartmentId } } = useContext(AppContext);
    const [access, setAccess] = useState<{ departmentId?: string; allowed: boolean; error?: string }>({ allowed: false });
    useEffect(() => {
        let current = true;
        setAccess({ allowed: false });
        if (activeDepartmentId) {
            fetchFranceAccess(activeDepartmentId)
                .then(() => { if (current) setAccess({ departmentId: activeDepartmentId, allowed: true }); })
                .catch((error) => {
                    if (current) setAccess({
                        departmentId: activeDepartmentId,
                        allowed: false,
                        error: error.response?.status === 403
                            ? 'Ce rapport est réservé aux comptes France et aux utilisateurs habilités.'
                            : 'Impossible de vérifier votre accès au rapport. Veuillez réessayer.',
                    });
                });
        }
        return () => { current = false; };
    }, [activeDepartmentId]);
    if (!activeDepartmentId || access.departmentId !== activeDepartmentId) return <Spin />;
    if (!access.allowed) return <Alert type="error" message={access.error} />;
    return <>{children}</>;
};
export default FrancePayrollGate;
