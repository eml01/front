import { isPayrollLockError } from '@/components/PayrollLockRefusal';
import { Modal } from 'antd';
import React from 'react';

const messagesFrom = (value: unknown): string[] => {
    if (typeof value === 'string') return value.trim() ? [value.trim()] : [];
    if (Array.isArray(value)) return value.flatMap(messagesFrom);
    if (value && typeof value === 'object') return Object.values(value).flatMap(messagesFrom);
    return [];
};

/** Keep payroll validation details visible until the user dismisses them. */
export async function showPayrollError(error: any, title: string): Promise<void> {
    // The HTTP interceptor already explains planning/clocking payroll locks.
    if (isPayrollLockError(error)) return;

    const status = error?.response?.status;
    let body = error?.response?.data;
    if (body instanceof Blob) {
        try { body = JSON.parse(await body.text()); } catch { body = null; }
    }
    let details: string[] = [];
    let nextStep = '';
    if (status === 401) {
        details = ['Votre session a expiré.'];
        nextStep = 'Reconnectez-vous, puis relancez l’action.';
    } else if (status === 403) {
        details = ['Vous ne disposez pas des droits nécessaires pour cette action.'];
        nextStep = 'Demandez à un administrateur de vérifier vos accès.';
    } else if (status >= 500) {
        details = ['Le serveur n’a pas pu terminer cette action.'];
        nextStep = 'Réessayez dans quelques instants. Si le problème persiste, contactez le support en précisant l’action et la période concernées.';
    } else if (!error?.response) {
        details = ['La réponse du serveur n’a pas pu être reçue.'];
        nextStep = 'Vérifiez votre connexion. Rechargez le rapport pour vérifier le résultat avant de relancer l’action.';
    } else {
        details = messagesFrom(body?.errors);
        if (!details.length) details = messagesFrom(body?.message || body?.error);
        if (status === 423) {
            if (!details.length) details = ['Cette période de paie est verrouillée.'];
            nextStep = 'Demandez la réouverture de la période de paie avant de la modifier.';
        } else if (details.length) {
            nextStep = 'Corrigez les points indiqués, puis relancez l’action.';
        } else {
            details = ['Cette action n’a pas pu être terminée.'];
            nextStep = 'Rechargez le rapport et réessayez. Si le problème persiste, contactez le support.';
        }
    }
    details = Array.from(new Set(details));
    Modal.error({
        title,
        width: 640,
        okText: 'Fermer',
        maskClosable: false,
        content: <div style={{ color: '#1f2937', lineHeight: 1.6 }}>
            <div style={{ maxHeight: '50vh', overflowY: 'auto', overflowWrap: 'anywhere' }}>
                {details.length === 1 ? <p style={{ whiteSpace: 'pre-line' }}>{details[0]}</p> : <ul style={{ paddingLeft: 20 }}>
                    {details.map((detail) => <li key={detail} style={{ marginBottom: 12, whiteSpace: 'pre-wrap' }}>{detail}</li>)}
                </ul>}
            </div>
            <p style={{ margin: '12px 0 0', padding: 12, borderRadius: 6, background: '#eff6ff', color: '#1e3a5f' }}>{nextStep}</p>
        </div>,
    });
}
