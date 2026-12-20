import { useAppState } from '@/hooks/use-app-state';
import { handleError } from '@/utils';
import { QuestionCircleOutlined } from '@ant-design/icons';
import { Button, Card, Input, message, Select, Spin, Table, Tooltip } from 'antd';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchBonusTemplates, fetchExportMappings, saveExportMappings } from '../api';

const FORMAT = 'silae';

// Mapping source_field keys — must match ExportService (backend) exactly.
const SOURCE_WORKED_HOURS = 'worked_hours';
const SOURCE_MEALS = 'meals';
const SOURCE_ENTRY_EXIT = 'entry_exit';
const dayoffSource = (id: number | string) => `dayoff:${id}`;
const bonusSource = (id: number | string) => `bonus_template:${id}`;

type RowKind = 'fixed' | 'worked' | 'absence' | 'bonus';

interface ElementRow {
	source: string;
	label: string;
	kind: RowKind;
}

interface MappingValue {
	target_code: string;
	date_mode: string | null;
}

const asArray = (...candidates: any[]): any[] => {
	for (const c of candidates) {
		if (Array.isArray(c)) return c;
	}
	return [];
};

const SilaeMappingCard: React.FC = () => {
	const { t } = useTranslation(undefined, { useSuspense: false });
	const { activeDepartmentId, dayoffs } = useAppState();

	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [bonusTemplates, setBonusTemplates] = useState<any[]>([]);
	const [values, setValues] = useState<Record<string, MappingValue>>({});

	useEffect(() => {
		if (!activeDepartmentId) return;
		setLoading(true);

		Promise.all([fetchBonusTemplates(activeDepartmentId), fetchExportMappings(activeDepartmentId, FORMAT)])
			.then(([bonusRes, mapRes]) => {
				setBonusTemplates(
					asArray(bonusRes.data?.templates, bonusRes.data?.bonus_templates, bonusRes.data?.data, bonusRes.data),
				);

				const existing: Record<string, MappingValue> = {};
				asArray(mapRes.data?.mappings, mapRes.data).forEach((m: any) => {
					existing[m.source_field] = {
						target_code: m.target_code ?? '',
						date_mode: m.date_mode ?? null,
					};
				});
				setValues(existing);
			})
			.catch(handleError)
			.finally(() => setLoading(false));
	}, [activeDepartmentId]);

	const rows = useMemo<ElementRow[]>(() => {
		const fixed: ElementRow[] = [
			{ source: SOURCE_WORKED_HOURS, label: t('SILAE.ELEMENT_WORKED_HOURS'), kind: 'worked' },
			{ source: SOURCE_MEALS, label: t('SILAE.ELEMENT_MEALS'), kind: 'fixed' },
			{ source: SOURCE_ENTRY_EXIT, label: t('SILAE.ELEMENT_ENTRY_EXIT'), kind: 'fixed' },
		];
		const absences: ElementRow[] = asArray(dayoffs).map((d: any) => ({
			source: dayoffSource(d.id),
			label: d.name ?? t('SILAE.LEAVE_FALLBACK', { id: d.id }),
			kind: 'absence',
		}));
		const bonuses: ElementRow[] = bonusTemplates.map((b) => ({
			source: bonusSource(b.id),
			label: b.name ?? t('SILAE.BONUS_FALLBACK', { id: b.id }),
			kind: 'bonus',
		}));
		return [...fixed, ...absences, ...bonuses];
	}, [dayoffs, bonusTemplates, t]);

	const setCode = (source: string, code: string) => {
		setValues((prev) => ({
			...prev,
			[source]: { target_code: code, date_mode: prev[source]?.date_mode ?? null },
		}));
	};

	const setMode = (source: string, mode: string) => {
		setValues((prev) => ({
			...prev,
			[source]: { target_code: prev[source]?.target_code ?? '', date_mode: mode },
		}));
	};

	const needsMode = (kind: RowKind) => kind === 'absence' || kind === 'bonus';

	const handleSave = () => {
		if (!activeDepartmentId) return;

		const withCode = rows.filter((r) => (values[r.source]?.target_code ?? '').trim() !== '');

		// A code without a granularity is ambiguous: require an explicit choice
		// for absences and bonuses (worked hours default to monthly).
		const missing = withCode.filter((r) => needsMode(r.kind) && !values[r.source]?.date_mode);
		if (missing.length > 0) {
			message.error(t('SILAE.GRANULARITY_REQUIRED', { items: missing.map((r) => r.label).join(', ') }));
			return;
		}

		setSaving(true);
		const mappings = withCode.map((r) => ({
			source_field: r.source,
			target_code: values[r.source].target_code.trim(),
			target_label: r.label,
			date_mode: values[r.source].date_mode ?? (r.kind === 'worked' ? 'monthly' : null),
		}));

		saveExportMappings(activeDepartmentId, { format: FORMAT, mappings })
			.then(() => {
				setSaving(false);
				message.success(t('GLOBAL.SAVE_OK'));
			})
			.catch((err) => {
				setSaving(false);
				handleError(err);
			});
	};

	const modeOptions = (kind: RowKind) => {
		if (kind === 'worked') {
			return [
				{ value: 'monthly', label: t('SILAE.MONTHLY_ONE_LINE') },
				{ value: 'daily', label: t('SILAE.PER_DAY') },
			];
		}
		if (kind === 'absence') {
			return [
				{ value: 'daily', label: t('SILAE.PER_DAY') },
				{ value: 'range', label: t('SILAE.PER_RANGE') },
			];
		}
		if (kind === 'bonus') {
			return [
				{ value: 'monthly', label: t('SILAE.CURRENT_MONTH') },
				{ value: 'previous_month', label: t('SILAE.PREVIOUS_MONTH') },
			];
		}
		return [];
	};

	const columns = [
		{
			title: t('SILAE.COL_ELEMENT'),
			dataIndex: 'label',
			key: 'label',
		},
		{
			title: t('SILAE.COL_CODE'),
			key: 'code',
			width: 220,
			render: (_: unknown, r: ElementRow) => (
				<Input
					placeholder={t('SILAE.CODE_PLACEHOLDER')}
					value={values[r.source]?.target_code ?? ''}
					onChange={(e) => setCode(r.source, e.target.value)}
				/>
			),
		},
		{
			title: (
				<span>
					{t('SILAE.COL_GRANULARITY')}{' '}
					<Tooltip
						title={
							<div style={{ lineHeight: 1.5 }}>
								{t('SILAE.TOOLTIP_INTRO')}
								<br />
								<b>{t('SILAE.MONTHLY')}</b> : {t('SILAE.TOOLTIP_MONTHLY_DESC')}
								<br />
								<b>{t('SILAE.PER_DAY')}</b> : {t('SILAE.TOOLTIP_PER_DAY_DESC')}
								<br />
								<b>{t('SILAE.PER_RANGE')}</b> : {t('SILAE.TOOLTIP_PER_RANGE_DESC')}
							</div>
						}
					>
						<QuestionCircleOutlined style={{ color: '#999', cursor: 'help' }} />
					</Tooltip>
				</span>
			),
			key: 'mode',
			width: 260,
			render: (_: unknown, r: ElementRow) => {
				const options = modeOptions(r.kind);
				if (options.length === 0) {
					return <span style={{ color: '#bbb' }}>{t('SILAE.MONTHLY')}</span>;
				}
				const fallback = r.kind === 'worked' ? 'monthly' : undefined;
				const hasCode = (values[r.source]?.target_code ?? '').trim() !== '';
				const missingMode = needsMode(r.kind) && hasCode && !values[r.source]?.date_mode;
				return (
					<Select
						style={{ width: '100%' }}
						status={missingMode ? 'error' : undefined}
						placeholder={t('SILAE.GRANULARITY_PLACEHOLDER')}
						value={values[r.source]?.date_mode ?? fallback}
						onChange={(v) => setMode(r.source, v)}
						options={options}
					/>
				);
			},
		},
	];

	return (
		<Card
			title={t('SILAE.CODES_TITLE')}
			style={{ marginTop: 24 }}
			extra={
				<Button type="primary" loading={saving} onClick={handleSave}>
					{t('GLOBAL.SAVE')}
				</Button>
			}
		>
			<p style={{ color: '#888', marginBottom: 16 }}>{t('SILAE.CODES_INTRO')}</p>
			<Spin spinning={loading}>
				<Table dataSource={rows} columns={columns} rowKey="source" pagination={false} size="small" />
			</Spin>
		</Card>
	);
};

export default SilaeMappingCard;
