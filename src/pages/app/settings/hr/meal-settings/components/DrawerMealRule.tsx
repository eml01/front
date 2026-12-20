import AppContext from '@/pages/app/context';
import {
	createMealRule,
	updateMealRule,
} from '@/pages/app/reports/pay-france/api';
import {
	IMealRule,
	MealCalculationMethod,
	RuleMealType,
} from '@/pages/app/reports/pay-france/types';
import { IUserStatus } from '@/types/user-status.model';
import { handleError } from '@/utils';
import {
	Button,
	Checkbox,
	Form,
	Input,
	InputNumber,
	Modal,
	Radio,
	Select,
	Slider,
	Switch,
	TimePicker,
	Tooltip,
	Typography,
} from 'antd';
import { InfoCircleOutlined } from '@ant-design/icons';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const { Text } = Typography;

const RULE_MEAL_TYPES: RuleMealType[] = ['AN', 'PP', 'TR'];
const CALC_METHODS: MealCalculationMethod[] = ['per_day', 'per_shift', 'advanced'];

interface Props {
	className?: string;
	visible: boolean;
	rule: IMealRule | null;
	userCategories: IUserStatus[];
	onClose: () => void;
	onSave: () => void;
}

const DrawerMealRule: React.FC<Props> = ({ className, visible, rule, userCategories, onClose, onSave }) => {
	const { t } = useTranslation(undefined, { useSuspense: false });
	const [form] = Form.useForm();
	const [saving, setSaving] = useState(false);

	const {
		state: { activeDepartmentId },
	} = useContext(AppContext);

	const mealType: RuleMealType = Form.useWatch('meal_type', form) ?? 'AN';
	const calcMethod: MealCalculationMethod = Form.useWatch('calculation_method', form) ?? 'per_day';
	const breakfastEnabled: boolean = Form.useWatch('breakfast_enabled', form) ?? false;
	const isDefault: boolean = Form.useWatch('is_default', form) ?? false;

	useEffect(() => {
		if (!visible) return;

		if (rule) {
			form.setFieldsValue({
				name: rule.name,
				meal_type: rule.meal_type,
				amount_per_meal: rule.amount_per_meal,
				icn_amount_per_meal: rule.icn_amount_per_meal,
				icn_auto_generate: rule.icn_auto_generate ?? true,
				calculation_method: rule.calculation_method,
				min_duration_minutes: rule.advanced_criteria?.min_duration_minutes ?? 300,
				lunch_start: rule.lunch_start ? moment(rule.lunch_start, 'HH:mm') : moment('11:00', 'HH:mm'),
				lunch_end: rule.lunch_end ? moment(rule.lunch_end, 'HH:mm') : moment('14:00', 'HH:mm'),
				dinner_start: rule.dinner_start ? moment(rule.dinner_start, 'HH:mm') : moment('18:00', 'HH:mm'),
				dinner_end: rule.dinner_end ? moment(rule.dinner_end, 'HH:mm') : moment('21:00', 'HH:mm'),
				breakfast_enabled: rule.breakfast_enabled ?? false,
				breakfast_start: rule.breakfast_start ? moment(rule.breakfast_start, 'HH:mm') : moment('06:00', 'HH:mm'),
				breakfast_end: rule.breakfast_end ? moment(rule.breakfast_end, 'HH:mm') : moment('09:00', 'HH:mm'),
				tr_face_value: rule.tr_face_value ?? 9.48,
				tr_employer_pct: rule.tr_employer_pct ?? 60,
				is_default: rule.is_default ?? false,
				is_active: rule.is_active ?? true,
				condition_roles: rule.conditions?.roles ?? [],
			});
		} else {
			form.resetFields();
		}
	}, [visible, rule]);

	const handleFinish = async (values: Record<string, unknown>) => {
		if (!activeDepartmentId) return;
		setSaving(true);

		try {
			const roles = (values.condition_roles as number[]) ?? [];
			const conditions = isDefault
				? null
				: {
						roles,
						establishments: [],
						contract_types: [],
						tags: [],
				  };

			const payload: Record<string, unknown> = {
				name: values.name,
				meal_type: values.meal_type,
				amount_per_meal: values.amount_per_meal,
				icn_amount_per_meal: mealType === 'AN' ? values.icn_amount_per_meal ?? null : null,
				icn_auto_generate: mealType === 'AN' ? values.icn_auto_generate ?? true : true,
				calculation_method: values.calculation_method,
				lunch_start: (values.lunch_start as moment.Moment)?.format('HH:mm') ?? '11:00',
				lunch_end: (values.lunch_end as moment.Moment)?.format('HH:mm') ?? '14:00',
				dinner_start: (values.dinner_start as moment.Moment)?.format('HH:mm') ?? '18:00',
				dinner_end: (values.dinner_end as moment.Moment)?.format('HH:mm') ?? '21:00',
				breakfast_enabled: values.breakfast_enabled ?? false,
				breakfast_start: values.breakfast_enabled
					? (values.breakfast_start as moment.Moment)?.format('HH:mm') ?? null
					: null,
				breakfast_end: values.breakfast_enabled
					? (values.breakfast_end as moment.Moment)?.format('HH:mm') ?? null
					: null,
				tr_face_value: mealType === 'TR' ? values.tr_face_value : null,
				tr_employer_pct: mealType === 'TR' ? values.tr_employer_pct : null,
				advanced_criteria:
					calcMethod === 'advanced'
						? { min_duration_minutes: values.min_duration_minutes ?? 300 }
						: null,
				is_default: values.is_default ?? false,
				is_active: values.is_active ?? true,
				conditions,
			};

			if (rule?.id) {
				await updateMealRule(activeDepartmentId, rule.id, payload);
			} else {
				await createMealRule(activeDepartmentId, payload);
			}

			onSave();
			onClose();
		} catch (err) {
			handleError(err);
		} finally {
			setSaving(false);
		}
	};

	const showTimeRanges = calcMethod === 'per_shift' || calcMethod === 'advanced';

	const typeDescKey = `MEAL_SETTINGS.TYPE_${mealType}_DESC`;

	return (
		<Modal
			title={null}
			visible={visible}
			onCancel={onClose}
			width={900}
			destroyOnClose
			footer={null}
			bodyStyle={{ padding: 0 }}
			centered
		>
			<div className={className}>
				<Form
					form={form}
					layout="vertical"
					onFinish={handleFinish}
					initialValues={{
						meal_type: 'AN',
						amount_per_meal: 5.35,
						icn_auto_generate: true,
						calculation_method: 'per_day',
						min_duration_minutes: 300,
						lunch_start: moment('11:00', 'HH:mm'),
						lunch_end: moment('14:00', 'HH:mm'),
						dinner_start: moment('18:00', 'HH:mm'),
						dinner_end: moment('21:00', 'HH:mm'),
						breakfast_enabled: false,
						breakfast_start: moment('06:00', 'HH:mm'),
						breakfast_end: moment('09:00', 'HH:mm'),
						tr_face_value: 9.48,
						tr_employer_pct: 60,
						is_default: false,
						is_active: true,
					}}
				>
					{/* ─── Header ─── */}
					<div className="modal-header">
						<h2>{rule?.id ? t('MEAL_SETTINGS.EDIT_RULE') : t('MEAL_SETTINGS.ADD_RULE')}</h2>
					</div>

					{/* ─── Name + Active row ─── */}
					<div className="modal-body">
						<div className="top-row">
							<Form.Item
								name="name"
								label={t('MEAL_SETTINGS.RULE_NAME')}
								rules={[{ required: true, message: t('GLOBAL.REQUIRED_FIELD') }]}
								className="name-field"
							>
								<Input placeholder={t('MEAL_SETTINGS.RULE_NAME_PLACEHOLDER')} size="large" />
							</Form.Item>
							<Form.Item
								name="is_active"
								label={t('MEAL_SETTINGS.ACTIVE')}
								valuePropName="checked"
								className="active-field"
							>
								<Switch />
							</Form.Item>
						</div>

						{/* ─── Two-column layout ─── */}
						<div className="columns">
							{/* ─── Left column: Type, Amount, Calculation ─── */}
							<div className="col-left">
								{/* Type + Amount row */}
								<div className="card">
									<div className="inline-fields">
										<Form.Item
											name="meal_type"
											label={t('MEAL_SETTINGS.TYPE_LABEL')}
											rules={[{ required: true }]}
											className="type-select-field"
										>
											<Select size="large">
												{RULE_MEAL_TYPES.map((type) => (
													<Select.Option key={type} value={type}>
														{t(`MEAL_SETTINGS.TYPE_${type}`)}
													</Select.Option>
												))}
											</Select>
										</Form.Item>
										<Form.Item
											name="amount_per_meal"
											label={t('MEAL_SETTINGS.AMOUNT_LABEL')}
											rules={[{ required: true }]}
											className="amount-field"
										>
											<InputNumber
												min={0}
												step={0.01}
												precision={2}
												size="large"
												style={{ width: '100%' }}
												addonAfter="€"
											/>
										</Form.Item>
									</div>
									<Text type="secondary" className="type-desc">{t(typeDescKey)}</Text>
								</div>

								{/* Extra options per type */}
								{(mealType === 'AN' || mealType === 'TR') && (
								<div className="card">
									{mealType === 'AN' && (
										<>
											<div className="icn-row">
												<Form.Item
													name="icn_amount_per_meal"
													label={
														<span>
															{t('MEAL_SETTINGS.ICN_AMOUNT_LABEL')}{' '}
															<Tooltip title={t('MEAL_SETTINGS.ICN_AMOUNT_PLACEHOLDER')}>
																<InfoCircleOutlined style={{ color: '#999' }} />
															</Tooltip>
														</span>
													}
													style={{ flex: 1, marginBottom: 4 }}
												>
													<InputNumber
														min={0}
														step={0.01}
														precision={2}
														style={{ width: '100%' }}
														placeholder={t('MEAL_SETTINGS.ICN_AMOUNT_PLACEHOLDER')}
													/>
												</Form.Item>
											</div>
											<Form.Item name="icn_auto_generate" valuePropName="checked" style={{ marginBottom: 0 }}>
												<Checkbox>{t('MEAL_SETTINGS.ICN_AUTO_GENERATE')}</Checkbox>
											</Form.Item>
										</>
									)}

									{mealType === 'TR' && (
										<div className="tr-details">
											<div className="time-row">
												<Form.Item
													name="tr_face_value"
													label={t('MEAL_SETTINGS.TR_FACE_VALUE')}
													className="time-field"
												>
													<InputNumber min={0} step={0.01} precision={2} style={{ width: '100%' }} addonAfter="€" />
												</Form.Item>
												<Form.Item
													name="tr_employer_pct"
													label={t('MEAL_SETTINGS.TR_EMPLOYER_PCT')}
													className="time-field"
												>
													<InputNumber min={50} max={60} step={1} style={{ width: '100%' }} addonAfter="%" />
												</Form.Item>
											</div>
											<Text type="secondary" className="tr-info">
												{t('MEAL_SETTINGS.TR_INFO')}
											</Text>
										</div>
									)}
								</div>
								)}

								{/* Calculation method card */}
								<div className="card">
									<div className="card-title">{t('MEAL_SETTINGS.CALC_LABEL')}</div>
									<Form.Item
										name="calculation_method"
										rules={[{ required: true }]}
										style={{ marginBottom: showTimeRanges ? 16 : 0 }}
									>
										<Radio.Group className="calc-radio-group">
											{CALC_METHODS.map((method) => {
												const key = method.toUpperCase();
												return (
													<Radio key={method} value={method} className="calc-radio-item">
														<div>
															<div className="calc-label">{t(`MEAL_SETTINGS.CALC_${key}`)}</div>
															<div className="calc-desc">{t(`MEAL_SETTINGS.CALC_${key}_DESC`)}</div>
														</div>
													</Radio>
												);
											})}
										</Radio.Group>
									</Form.Item>

									{showTimeRanges && (
										<div className="time-ranges-section">
											{calcMethod === 'advanced' && (
												<div className="duration-field">
													<Form.Item
														name="min_duration_minutes"
														label={t('MEAL_SETTINGS.MIN_DURATION_LABEL')}
														tooltip={t('MEAL_SETTINGS.MIN_DURATION_PLACEHOLDER')}
													>
														<Slider
															min={60}
															max={720}
															step={30}
															marks={{
																60: '1h',
																180: '3h',
																300: '5h',
																480: '8h',
																720: '12h',
															}}
															tipFormatter={(val) => {
																if (!val) return '';
																const h = Math.floor(val / 60);
																const m = val % 60;
																return m > 0 ? `${h}h${m.toString().padStart(2, '0')}` : `${h}h`;
															}}
														/>
													</Form.Item>
												</div>
											)}
											<div className="card-subtitle">{t('MEAL_SETTINGS.TIME_RANGES_TITLE')}</div>
											<div className="time-row">
												<Form.Item name="lunch_start" label={t('MEAL_SETTINGS.LUNCH_START')} className="time-field">
													<TimePicker format="HH:mm" style={{ width: '100%' }} />
												</Form.Item>
												<Form.Item name="lunch_end" label={t('MEAL_SETTINGS.LUNCH_END')} className="time-field">
													<TimePicker format="HH:mm" style={{ width: '100%' }} />
												</Form.Item>
											</div>
											<div className="time-row">
												<Form.Item name="dinner_start" label={t('MEAL_SETTINGS.DINNER_START')} className="time-field">
													<TimePicker format="HH:mm" style={{ width: '100%' }} />
												</Form.Item>
												<Form.Item name="dinner_end" label={t('MEAL_SETTINGS.DINNER_END')} className="time-field">
													<TimePicker format="HH:mm" style={{ width: '100%' }} />
												</Form.Item>
											</div>
											<Form.Item
												name="breakfast_enabled"
												label={t('MEAL_SETTINGS.BREAKFAST_ENABLED')}
												valuePropName="checked"
												style={{ marginBottom: breakfastEnabled ? 12 : 0 }}
											>
												<Switch size="small" />
											</Form.Item>
											{breakfastEnabled && (
												<div className="time-row">
													<Form.Item name="breakfast_start" label={t('MEAL_SETTINGS.BREAKFAST_START')} className="time-field">
														<TimePicker format="HH:mm" style={{ width: '100%' }} />
													</Form.Item>
													<Form.Item name="breakfast_end" label={t('MEAL_SETTINGS.BREAKFAST_END')} className="time-field">
														<TimePicker format="HH:mm" style={{ width: '100%' }} />
													</Form.Item>
												</div>
											)}
										</div>
									)}
								</div>
							</div>

							{/* ─── Right column: Conditions ─── */}
							<div className="col-right">
								<div className="card card-conditions">
									<div className="card-title">
										{t('MEAL_SETTINGS.CONDITIONS')}
										<Tooltip title={t('MEAL_SETTINGS.PRIORITY_HELP')}>
											<InfoCircleOutlined style={{ marginLeft: 6, color: '#999' }} />
										</Tooltip>
									</div>

									<Form.Item name="is_default" valuePropName="checked" style={{ marginBottom: 16 }}>
										<Checkbox>{t('MEAL_SETTINGS.IS_DEFAULT')}</Checkbox>
									</Form.Item>

									{!isDefault && (
										<>
											<Form.Item
												name="condition_roles"
												label={t('MEAL_SETTINGS.CONDITIONS_ROLES')}
											>
												<Select
													mode="multiple"
													placeholder={t('MEAL_SETTINGS.CONDITIONS_NONE')}
													allowClear
													style={{ width: '100%' }}
												>
													{userCategories.map((cat) => (
														<Select.Option key={cat.id} value={Number(cat.id)}>
															{cat.name}
														</Select.Option>
													))}
												</Select>
											</Form.Item>
										</>
									)}
								</div>
							</div>
						</div>
					</div>

					{/* ─── Footer ─── */}
					<div className="modal-footer">
						<Button onClick={onClose} size="large">
							{t('GLOBAL.CANCEL')}
						</Button>
						<Button type="primary" htmlType="submit" loading={saving} size="large">
							{t('GLOBAL.SAVE')}
						</Button>
					</div>
				</Form>
			</div>
		</Modal>
	);
};

export default styled(DrawerMealRule)`
	/* ─── Modal structure ─── */
	.modal-header {
		padding: 20px 28px 0;
		h2 {
			margin: 0;
			font-size: 20px;
			font-weight: 700;
			color: #1a1a2e;
		}
	}

	.modal-body {
		padding: 20px 28px;
		max-height: calc(80vh - 130px);
		overflow-y: auto;
	}

	.modal-footer {
		display: flex;
		justify-content: flex-end;
		gap: 12px;
		padding: 16px 28px;
		border-top: 1px solid #f0f0f0;
		background: #fafafa;
		border-radius: 0 0 8px 8px;
	}

	/* ─── Top row: name + active ─── */
	.top-row {
		display: flex;
		align-items: flex-start;
		gap: 24px;
		margin-bottom: 8px;

		.name-field {
			flex: 1;
		}
		.active-field {
			width: 70px;
			text-align: center;
		}
	}

	/* ─── Two columns ─── */
	.columns {
		display: flex;
		gap: 24px;
	}

	.col-left {
		flex: 1;
		min-width: 0;
	}

	.col-right {
		width: 280px;
		flex-shrink: 0;
	}

	/* ─── Cards ─── */
	.card {
		background: #f8f9fb;
		border: 1px solid #e8ecf1;
		border-radius: 10px;
		padding: 16px 20px;
		margin-bottom: 16px;

		.card-title {
			font-size: 13px;
			font-weight: 700;
			text-transform: uppercase;
			letter-spacing: 0.4px;
			color: #6b7280;
			margin-bottom: 12px;
		}

		.card-subtitle {
			font-size: 13px;
			font-weight: 600;
			color: #374151;
			margin-bottom: 10px;
			padding-top: 8px;
			border-top: 1px dashed #e0e0e0;
		}
	}

	.card-conditions {
		position: sticky;
		top: 0;
	}

	/* ─── Inline type + amount fields ─── */
	.inline-fields {
		display: flex;
		gap: 16px;
		align-items: flex-start;

		.type-select-field {
			flex: 1;
		}

		.amount-field {
			width: 180px;
		}
	}

	.type-desc {
		display: block;
		font-size: 12px;
		margin-top: 4px;
	}

	/* ─── Calculation method ─── */
	.calc-radio-group {
		display: flex;
		flex-direction: column;
		gap: 4px;

		.ant-radio-wrapper {
			padding: 6px 0;
		}
	}

	.calc-label {
		font-weight: 600;
		font-size: 13px;
		color: #1a1a2e;
	}

	.calc-desc {
		font-size: 11px;
		color: #9ca3af;
		margin-top: 1px;
	}

	/* ─── Duration slider ─── */
	.duration-field {
		margin-bottom: 16px;
		padding-bottom: 8px;
		border-bottom: 1px dashed #e0e0e0;

		.ant-slider-mark-text {
			font-size: 11px;
			color: #999;
		}
	}

	/* ─── Time ranges ─── */
	.time-ranges-section {
		background: #fff;
		border: 1px solid #e8ecf1;
		border-radius: 8px;
		padding: 12px 16px;
	}

	.time-row {
		display: flex;
		gap: 12px;

		.time-field {
			flex: 1;
		}
	}

	/* ─── ICN / TR specific ─── */
	.icn-row {
		display: flex;
		gap: 12px;
	}

	.tr-details {
		margin-top: 12px;
		padding-top: 12px;
		border-top: 1px dashed #e0e0e0;
	}

	.tr-info {
		display: block;
		font-size: 11px;
		line-height: 1.4;
	}

	/* ─── Responsive ─── */
	@media (max-width: 768px) {
		.columns {
			flex-direction: column;
		}
		.col-right {
			width: 100%;
		}
		.modal-body {
			max-height: calc(90vh - 130px);
		}
	}
`;
