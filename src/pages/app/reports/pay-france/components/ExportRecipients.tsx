import { SearchOutlined } from '@ant-design/icons';
import { Button, Checkbox, Input, Modal, Radio } from 'antd';
import React, { useEffect, useMemo, useState } from 'react';
import styled from 'styled-components';

export interface IExportRecipient {
	id: number;
	name: string;
}

interface Props {
	className?: string;
	/** What is about to be exported, as the menu named it. Nothing is on screen without one. */
	title: string | null;
	/** The salariés of the report as it is being read. */
	employees: IExportRecipient[];
	onCancel: () => void;
	/** The salariés picked, or null for all of them. */
	onConfirm: (employeeIds: number[] | null) => void;
}

// Past this many names the list no longer reads at a glance, and a search earns its line.
const SEARCH_FROM = 10;

/**
 * Who goes into the file: everybody in the report, or the salariés ticked here. A payroll
 * manager sends a late arrival on their own, or everybody but the one still being checked.
 */
const ExportRecipients: React.FC<Props> = ({ className, title, employees, onCancel, onConfirm }) => {
	const [everyone, setEveryone] = useState(true);
	const [picked, setPicked] = useState<Set<number>>(new Set());
	const [search, setSearch] = useState('');

	// Every opening starts from the whole report, each box ticked for whoever narrows it down.
	useEffect(() => {
		if (title === null) return;
		setEveryone(true);
		setPicked(new Set(employees.map((employee) => employee.id)));
		setSearch('');
	}, [title]);

	const shown = useMemo(() => {
		const term = search.trim().toLowerCase();

		return term ? employees.filter((employee) => employee.name.toLowerCase().includes(term)) : employees;
	}, [employees, search]);

	// Ticking and unticking act on the names on screen, so a search narrows what they reach.
	const tick = (ids: number[], on: boolean) =>
		setPicked((previous) => {
			const next = new Set(previous);
			ids.forEach((id) => (on ? next.add(id) : next.delete(id)));

			return next;
		});

	// Every box still ticked is the whole report, and is sent as such.
	const confirm = () =>
		onConfirm(
			everyone || picked.size === employees.length
				? null
				: employees.filter((employee) => picked.has(employee.id)).map((employee) => employee.id),
		);

	return (
		<Modal
			className={className}
			title={title}
			visible={title !== null}
			width={520}
			okText="Exporter"
			cancelText="Annuler"
			okButtonProps={{ disabled: !everyone && picked.size === 0 }}
			onOk={confirm}
			onCancel={onCancel}
			destroyOnClose
		>
			<Radio.Group value={everyone ? 'all' : 'some'} onChange={(event) => setEveryone(event.target.value === 'all')}>
				<Radio value="all">Tous les salariés du rapport ({employees.length})</Radio>
				<Radio value="some">Choisir les salariés</Radio>
			</Radio.Group>
			{!everyone && (
				<div className="picker">
					{employees.length > SEARCH_FROM && (
						<Input
							allowClear
							autoFocus
							prefix={<SearchOutlined />}
							placeholder="Rechercher un salarié"
							value={search}
							onChange={(event) => setSearch(event.target.value)}
						/>
					)}
					<div className="picker-actions">
						<span className="picker-count">
							{picked.size} sur {employees.length}
						</span>
						<Button type="link" size="small" onClick={() => tick(shown.map((employee) => employee.id), true)}>
							Tout cocher
						</Button>
						<Button type="link" size="small" onClick={() => tick(shown.map((employee) => employee.id), false)}>
							Tout décocher
						</Button>
					</div>
					<div className="picker-list">
						{shown.map((employee) => (
							<Checkbox
								key={employee.id}
								checked={picked.has(employee.id)}
								onChange={(event) => tick([employee.id], event.target.checked)}
							>
								{employee.name}
							</Checkbox>
						))}
						{shown.length === 0 && <span className="picker-empty">Aucun salarié ne correspond.</span>}
					</div>
				</div>
			)}
		</Modal>
	);
};

export default styled(ExportRecipients)`
	.ant-radio-group {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.picker {
		margin-top: 16px;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.picker-actions {
		display: flex;
		align-items: center;
		gap: 4px;

		.picker-count {
			flex: 1;
			color: #6b7280;
			font-size: 12px;
		}
	}

	.picker-list {
		display: flex;
		flex-direction: column;
		gap: 6px;
		max-height: 320px;
		overflow-y: auto;
		border: 1px solid #f0f0f0;
		border-radius: 6px;
		padding: 8px 12px;

		.ant-checkbox-wrapper {
			margin-left: 0;
		}

		.picker-empty {
			color: #9ca3af;
		}
	}
`;
