import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getEmployeeName, IEmployee } from './types';

/**
 * Hook to toggle between hh:mm and decimal hour formats.
 */
export const useHoursFormat = () => {
	const [isHHMM, setIsHHMM] = useState<boolean>(true);

	const formatHours = useCallback(
		(decimal: number | null | undefined): string => {
			if (decimal == null) return '-';
			if (!isHHMM) return decimal.toFixed(2);

			const sign = decimal < 0 ? '-' : '';
			const abs = Math.abs(decimal);
			const hours = Math.floor(abs);
			const minutes = Math.round((abs % 1) * 60);
			if (hours === 0 && minutes > 0) return `${sign}${minutes}m`;
			return `${sign}${hours}h${minutes.toString().padStart(2, '0')}`;
		},
		[isHHMM],
	);

	return { isHHMM, setIsHHMM, formatHours };
};

export interface EmployeeSearchStore {
	term: string;
	setTerm: (value: string) => void;
}

/**
 * The name a report is being read through. Held by the report rather than by each of its tabs:
 * somebody looking for one salarié wants that salarié in their hours, their absences and their
 * leave, not to retype the name at every tab.
 */
export const EmployeeSearchContext = createContext<EmployeeSearchStore | null>(null);

/** The shared term where a report provides one, a private one anywhere else. */
export const useEmployeeSearch = (): [string, (value: string) => void] => {
	const shared = useContext(EmployeeSearchContext);
	const [own, setOwn] = useState<string>('');

	return shared ? [shared.term, shared.setTerm] : [own, setOwn];
};

export interface IEmployeeFilterItem {
	employee_id: number;
	employee?: IEmployee;
}

/**
 * Hook to filter items by employee name with debounce.
 */
export const useEmployeeFilter = <T extends IEmployeeFilterItem>(items: T[]) => {
	const [searchTerm, setSearchTerm] = useEmployeeSearch();
	const [debouncedTerm, setDebouncedTerm] = useState<string>('');
	const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	useEffect(() => {
		if (timerRef.current) {
			clearTimeout(timerRef.current);
		}
		timerRef.current = setTimeout(() => {
			setDebouncedTerm(searchTerm);
		}, 300);

		return () => {
			if (timerRef.current) {
				clearTimeout(timerRef.current);
			}
		};
	}, [searchTerm]);

	const filteredItems = useMemo(() => {
		if (!debouncedTerm) return items;
		const lower = debouncedTerm.toLowerCase();
		return (items ?? []).filter((item) => {
			const { fullName } = getEmployeeName(item.employee);
			return fullName.toLowerCase().includes(lower);
		});
	}, [items, debouncedTerm]);

	return { searchTerm, setSearchTerm, filteredItems };
};
