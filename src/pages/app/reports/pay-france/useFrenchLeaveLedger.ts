import AppContext from '@/pages/app/context';
import { isCountry } from '@/utils';
import { useContext, useEffect, useState } from 'react';
import { fetchEmployeeLeaveBalance } from './api';

export interface FrenchLeaveLedger {
	/** The establishment is French: elsewhere nothing is asked and nothing is shown. */
	french: boolean;
	/** True while the answer is not in yet, so a screen can wait instead of showing the wrong counter. */
	loading: boolean;
	/** The establishment activated the leave tracking: the ledger holds the rights. */
	tracked: boolean;
	balance: any;
	/** Reads the ledger again, after a screen has written to it. */
	reload: () => void;
}

/**
 * The paid leave the payroll ledger holds for one salarié.
 *
 * Where an establishment tracks its congés payés, this ledger is the only place the rights
 * live: L3141-3 counts them in jours, and the leave allotments of the HR profile decide
 * nothing for them any more. Screens read `tracked` to stop showing those allotments rather
 * than leave two counters contradicting each other on the same page.
 */
export const useFrenchLeaveLedger = (recordId?: string): FrenchLeaveLedger => {
	const {
		state: { activeDepartmentId, activeDepartment },
	} = useContext(AppContext);
	const [balance, setBalance] = useState<any>(null);
	const [loading, setLoading] = useState(true);
	const [reloads, setReloads] = useState(0);
	const french = Boolean(activeDepartment && isCountry(activeDepartment, ['FR']));

	useEffect(() => {
		setBalance(null);
		if (!french || !activeDepartmentId || !recordId) {
			setLoading(false);

			return;
		}
		setLoading(true);
		fetchEmployeeLeaveBalance(activeDepartmentId, recordId)
			.then(({ data }) => setBalance(data))
			// The profile must keep working whatever the payroll module answers: no ledger, so the
			// ordinary counters stay in place.
			.catch(() => setBalance(null))
			.finally(() => setLoading(false));
	}, [french, activeDepartmentId, recordId, reloads]);

	return { french, loading, balance, tracked: Boolean(balance?.tracked), reload: () => setReloads((count) => count + 1) };
};
