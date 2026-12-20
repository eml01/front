import colors from '@/styles/colors';
import { CheckCircleOutlined, SwapOutlined } from '@ant-design/icons';
import { Button, Input, Tag } from 'antd';
import moment from 'moment';
import React from 'react';
import { AlertLevel, IAlertDetail } from '../types';

/* ── Inline styles (Ant Drawer renders in a portal outside styled-components scope) ── */
const S = {
	body: { display: 'flex', flexDirection: 'column' as const, gap: 16 },
	card: {
		background: '#f8f9fb',
		border: '1px solid #e8e8e8',
		borderRadius: 10,
		overflow: 'hidden' as const,
	},
	cardTitle: {
		display: 'flex',
		alignItems: 'center' as const,
		fontSize: 11,
		fontWeight: 700 as const,
		textTransform: 'uppercase' as const,
		letterSpacing: 0.6,
		color: '#8c8c8c',
		padding: '10px 16px',
		background: '#f0f2f5',
		borderBottom: '1px solid #e8e8e8',
	},
	cardBody: { padding: '14px 16px' },
	employee: { fontSize: 15, fontWeight: 600 as const, color: colors.blue },
	ruleName: { fontSize: 14, fontWeight: 600 as const, color: '#1a1a1a', marginBottom: 4 },
	article: { fontSize: 12, color: '#8c8c8c', fontStyle: 'italic' as const, lineHeight: 1.4 },
	description: { fontSize: 13, color: '#444', lineHeight: 1.6, margin: 0 },
	context: { fontSize: 14, fontWeight: 500 as const, color: '#1a1a1a', fontFamily: 'SFMono-Regular, Consolas, monospace' },
	row2col: { display: 'flex', gap: 12 },
	cardHalf: { flex: 1, minWidth: 0 },
	valuesRow: { display: 'flex', alignItems: 'center' as const },
	valueBlock: { flex: 1, textAlign: 'center' as const, padding: '8px 0' },
	valueLabel: { fontSize: 11, textTransform: 'uppercase' as const, color: '#8c8c8c', marginBottom: 6, letterSpacing: 0.3 },
	valueBig: { fontSize: 22, fontWeight: 700 as const, lineHeight: 1.2 },
	valueSep: { fontSize: 12, color: '#bfbfbf', fontWeight: 600 as const, padding: '0 8px', flexShrink: 0 },
	ackCard: { background: '#f5faff', border: '1px dashed ' + colors.blue, borderRadius: 10, overflow: 'hidden' as const },
	ackDoneCard: { background: colors.greenExtraLight, border: '1px solid #b7eb8f', borderRadius: 10, padding: 16 },
	ackDoneRow: { display: 'flex', alignItems: 'flex-start' as const, gap: 12 },
	ackDate: { fontSize: 14, fontWeight: 500 as const, color: '#1a1a1a' },
	ackComment: { fontSize: 12, color: '#8c8c8c', marginTop: 4 },
};

const SEVERITY_LABELS: Record<AlertLevel, string> = {
	critical: 'Critique',
	warning: 'Attention',
	info: 'Info',
};

const LEVEL_HEX: Record<AlertLevel, string> = {
	critical: '#dc2626',
	warning: '#d97706',
	info: '#2563eb',
};

interface Props {
	alertDetail: IAlertDetail;
	ackComment: string;
	setAckComment: (v: string) => void;
	acknowledging: boolean;
	onAcknowledge: () => void;
}

const AlertDrawerContent: React.FC<Props> = ({ alertDetail, ackComment, setAckComment, acknowledging, onAcknowledge }) => (
	<div style={S.body}>
		{/* Employee */}
		<div style={S.card}>
			<div style={S.cardTitle}>Employé</div>
			<div style={S.cardBody}>
				<span style={S.employee}>{alertDetail.employee_name}</span>
			</div>
		</div>

		{/* Rule */}
		<div style={S.card}>
			<div style={S.cardTitle}>
				Règle
				{alertDetail.source === 'convention' && (
					<Tag color="purple" icon={<SwapOutlined />} style={{ marginLeft: 8, fontSize: 11 }}>Convention</Tag>
				)}
			</div>
			<div style={S.cardBody}>
				<div style={S.ruleName}>{alertDetail.rule_label}</div>
				{alertDetail.article_code && (
					<div style={S.article}>Article {alertDetail.article_code}</div>
				)}
				{alertDetail.convention_article && (
					<div style={S.article}>{alertDetail.convention_article}</div>
				)}
			</div>
		</div>

		{/* Description */}
		{alertDetail.description && (
			<div style={S.card}>
				<div style={S.cardTitle}>Description</div>
				<div style={S.cardBody}>
					<p style={S.description}>{alertDetail.description}</p>
				</div>
			</div>
		)}

		{/* Niveau + Contexte */}
		<div style={S.row2col}>
			<div style={{ ...S.card, ...S.cardHalf }}>
				<div style={S.cardTitle}>Niveau</div>
				<div style={S.cardBody}>
					<Tag
						color={alertDetail.level === 'critical' ? 'error' : alertDetail.level === 'warning' ? 'warning' : 'processing'}
						style={{ fontSize: 13 }}
					>
						{SEVERITY_LABELS[alertDetail.level] ?? alertDetail.level}
					</Tag>
				</div>
			</div>
			{alertDetail.context && (
				<div style={{ ...S.card, ...S.cardHalf }}>
					<div style={S.cardTitle}>Contexte</div>
					<div style={S.cardBody}>
						<span style={S.context}>{alertDetail.context}</span>
					</div>
				</div>
			)}
		</div>

		{/* Values */}
		<div style={S.card}>
			<div style={S.cardTitle}>Comparaison des valeurs</div>
			<div style={S.cardBody}>
				<div style={S.valuesRow}>
					<div style={S.valueBlock}>
						<div style={S.valueLabel}>Réel</div>
						<div style={{ ...S.valueBig, color: LEVEL_HEX[alertDetail.level] ?? '#2563eb' }}>
							{alertDetail.actual_value.toFixed(1)}{alertDetail.threshold_unit ?? 'h'}
						</div>
					</div>
					<div style={S.valueSep}>vs</div>
					<div style={S.valueBlock}>
						<div style={S.valueLabel}>
							{alertDetail.source === 'convention' ? 'Seuil convention' : 'Seuil légal'}
						</div>
						<div style={{ ...S.valueBig, color: '#1a1a1a' }}>
							{alertDetail.threshold_value.toFixed(1)}{alertDetail.threshold_unit ?? 'h'}
						</div>
					</div>
				</div>
			</div>
		</div>

		{/* Acknowledge */}
		{alertDetail.is_acknowledged ? (
			<div style={S.ackDoneCard}>
				<div style={S.ackDoneRow}>
					<CheckCircleOutlined style={{ color: colors.green, fontSize: 20 }} />
					<div>
						<div style={S.ackDate}>
							Acquitté le {moment(alertDetail.acknowledged_at).format('DD/MM/YYYY à HH:mm')}
						</div>
						{alertDetail.acknowledgment_comment && (
							<div style={S.ackComment}>{alertDetail.acknowledgment_comment}</div>
						)}
					</div>
				</div>
			</div>
		) : (
			<div style={S.ackCard}>
				<div style={S.cardTitle}>Acquitter cette alerte</div>
				<div style={S.cardBody}>
					<Input.TextArea
						rows={2}
						placeholder="Commentaire optionnel..."
						value={ackComment}
						onChange={(e) => setAckComment(e.target.value)}
					/>
					<Button
						type="primary"
						onClick={onAcknowledge}
						loading={acknowledging}
						block
						style={{ marginTop: 10 }}
					>
						Acquitter
					</Button>
				</div>
			</div>
		)}
	</div>
);

export default AlertDrawerContent;
