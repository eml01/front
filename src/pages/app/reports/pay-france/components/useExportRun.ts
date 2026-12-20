import AppContext from '@/pages/app/context';
import { usePusher } from '@/components/PusherProvider';
import { useAuthState } from '@/hooks/use-auth-state';
import { useContext, useEffect, useRef, useState } from 'react';
import { exportPeriod, fetchExports } from '../api';
import { IPayFranceExport } from '../types';

/**
 * Follows one export while a queued job builds it.
 *
 * The broadcast is what makes it feel instant, but it cannot be the only answer: broadcasting is
 * off by default per environment, and a socket that drops mid build would leave the screen
 * waiting forever. So the row is polled as well, and the broadcast only tells the poll to stop
 * waiting for its next tick.
 */
export const useExportRun = (periodId: number) => {
	const {
		state: { activeDepartmentId },
	} = useContext(AppContext);
	const { userDetails } = useAuthState();
	const pusher = usePusher();
	const [run, setRun] = useState<IPayFranceExport | null>(null);
	const [starting, setStarting] = useState(false);
	const watching = useRef<number | null>(null);

	const read = async () => {
		if (!activeDepartmentId || watching.current === null) return;
		const { data } = await fetchExports(activeDepartmentId, periodId);
		const current = (data.exports ?? []).find((row) => row.id === watching.current);
		if (!current) return;
		setRun(current);
		if (current.status !== 'queued' && current.status !== 'running') watching.current = null;
	};

	// A tick a second: one row, and only while something is being built.
	useEffect(() => {
		if (run === null || (run.status !== 'queued' && run.status !== 'running')) return;
		const tick = window.setInterval(() => { read().catch(() => undefined); }, 2000);

		return () => window.clearInterval(tick);
	}, [run?.id, run?.status, activeDepartmentId]);

	useEffect(() => {
		if (!pusher || !userDetails?.id || !activeDepartmentId) return;
		const name = `private-App.User.${userDetails.id}.Department.${activeDepartmentId}`;
		const channel = pusher.subscribe(name);
		const wake = () => { read().catch(() => undefined); };
		channel.bind('pay_france_export_generated', wake);
		channel.bind('pay_france_export_failed', wake);

		return () => {
			channel.unbind('pay_france_export_generated', wake);
			channel.unbind('pay_france_export_failed', wake);
			pusher.unsubscribe(name);
		};
	}, [pusher, userDetails?.id, activeDepartmentId, periodId]);

	const start = async (
		format: string,
		splitBySection: boolean,
		acknowledged: { leave: boolean; inputs: boolean },
		employeeIds: number[] | null = null,
	) => {
		if (!activeDepartmentId) return null;
		setStarting(true);
		try {
			const { data } = await exportPeriod(
				activeDepartmentId,
				periodId,
				format,
				splitBySection,
				acknowledged.leave,
				acknowledged.inputs,
				employeeIds,
			);
			watching.current = data.export.id;
			setRun(data.export);

			return data.export;
		} finally {
			setStarting(false);
		}
	};

	return { run, starting, start, dismiss: () => { watching.current = null; setRun(null); }, refresh: read };
};
