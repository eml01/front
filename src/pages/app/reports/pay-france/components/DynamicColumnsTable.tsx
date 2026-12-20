import { Table } from 'antd';
import React, { useMemo } from 'react';
import styled from 'styled-components';

export interface FixedColumn {
	key: string;
	title: string;
	width?: number;
	render?: (value: any, record: any) => React.ReactNode;
}

export interface DynamicColumn {
	key: string;
	title: string;
	tierType?: string;
}

interface Props {
	className?: string;
	rows: any[];
	fixedColumns: FixedColumn[];
	dynamicColumns: DynamicColumn[];
	formatValue?: (value: number | null | undefined) => string;
	onRowClick?: (record: any) => void;
	loading?: boolean;
	rowKey?: string;
}

const DynamicColumnsTable: React.FC<Props> = ({
	className,
	rows,
	fixedColumns,
	dynamicColumns,
	formatValue,
	onRowClick,
	loading,
	rowKey = 'employee_id',
}) => {
	const columns = useMemo(() => {
		const fixed = fixedColumns.map((col) => ({
			title: col.title,
			dataIndex: col.key,
			key: col.key,
			width: col.width,
			render: col.render,
			sorter: (a: any, b: any) => {
				const valA = a[col.key];
				const valB = b[col.key];
				if (typeof valA === 'string') return (valA ?? '').localeCompare(valB ?? '');
				return (valA ?? 0) - (valB ?? 0);
			},
		}));

		const dynamic = dynamicColumns.map((col) => ({
			title: col.title,
			dataIndex: col.key,
			key: col.key,
			render: (value: number | null | undefined) => (formatValue ? formatValue(value) : value ?? '-'),
			sorter: (a: any, b: any) => (a[col.key] ?? 0) - (b[col.key] ?? 0),
		}));

		return [...fixed, ...dynamic];
	}, [fixedColumns, dynamicColumns, formatValue]);

	const summary = useMemo(() => {
		if (rows.length === 0) return null;

		const totals: Record<string, number> = {};
		const allCols = [...fixedColumns, ...dynamicColumns];

		allCols.forEach((col) => {
			const values = rows.map((r) => r[col.key]);
			if (values.every((v) => typeof v === 'number' || v == null)) {
				totals[col.key] = values.reduce((sum: number, v: number | null) => sum + (v ?? 0), 0);
			}
		});

		return () => (
			<Table.Summary fixed>
				<Table.Summary.Row>
					{allCols.map((col, i) => (
						<Table.Summary.Cell key={col.key} index={i}>
							{i === 0 ? (
								<strong>Total</strong>
							) : totals[col.key] != null ? (
								<strong>{formatValue ? formatValue(totals[col.key]) : totals[col.key].toFixed(2)}</strong>
							) : null}
						</Table.Summary.Cell>
					))}
				</Table.Summary.Row>
			</Table.Summary>
		);
	}, [rows, fixedColumns, dynamicColumns, formatValue]);

	return (
		<div className={className}>
			<Table
				dataSource={rows}
				columns={columns}
				rowKey={rowKey}
				loading={loading}
				pagination={rows.length > 50 ? { pageSize: 50 } : false}
				scroll={{ x: 'max-content' }}
				summary={summary ?? undefined}
				onRow={
					onRowClick
						? (record) => ({
								onClick: () => onRowClick(record),
								style: { cursor: 'pointer' },
						  })
						: undefined
				}
				size="small"
			/>
		</div>
	);
};

export default styled(DynamicColumnsTable)`
	.ant-table-summary {
		background: #fafafa;
	}
`;
