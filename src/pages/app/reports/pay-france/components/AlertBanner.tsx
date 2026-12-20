import colors from '@/styles/colors';
import { ExclamationCircleOutlined, InfoCircleOutlined, WarningOutlined } from '@ant-design/icons';
import React from 'react';
import styled from 'styled-components';
import { IAlertCounts } from '../types';

interface Props {
	className?: string;
	counts: IAlertCounts | null;
	onClick?: () => void;
}

const AlertBanner: React.FC<Props> = ({ className, counts, onClick }) => {
	if (!counts || counts.total === 0) return null;

	const hasCritical = counts.critical > 0;
	const hasWarning = counts.warning > 0 && !hasCritical;

	const bannerClass = hasCritical ? 'banner-critical' : hasWarning ? 'banner-warning' : 'banner-info';

	return (
		<div className={`${className} ${bannerClass}`} onClick={onClick}>
			<div className="banner-left">
				{hasCritical ? (
					<ExclamationCircleOutlined className="banner-icon" />
				) : hasWarning ? (
					<WarningOutlined className="banner-icon" />
				) : (
					<InfoCircleOutlined className="banner-icon" />
				)}
				<span className="banner-text">
					{counts.total} alerte{counts.total > 1 ? 's' : ''} légale{counts.total > 1 ? 's' : ''}
					{counts.critical > 0 && (
						<span className="count-detail critical-count">
							{counts.critical} critique{counts.critical > 1 ? 's' : ''}
						</span>
					)}
					{counts.warning > 0 && (
						<span className="count-detail warning-count">
							{counts.warning} attention
						</span>
					)}
				</span>
			</div>
			<span className="banner-action">Voir les alertes &rarr;</span>
		</div>
	);
};

export default styled(AlertBanner)`
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 10px 16px;
	border-radius: 8px;
	margin-bottom: 16px;
	cursor: pointer;
	transition: box-shadow 0.2s;
	font-size: 13px;
	font-weight: 500;

	&:hover {
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
	}

	&.banner-critical {
		background: #fef2f2;
		border: 1px solid #fecaca;
		color: #dc2626;
	}

	&.banner-warning {
		background: #fffbeb;
		border: 1px solid #fde68a;
		color: #d97706;
	}

	&.banner-info {
		background: #eff6ff;
		border: 1px solid #bfdbfe;
		color: #2563eb;
	}

	.banner-left {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.banner-icon {
		font-size: 16px;
	}

	.banner-text {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.count-detail {
		font-size: 11px;
		padding: 2px 8px;
		border-radius: 10px;
		font-weight: 600;
	}

	.critical-count {
		background: #fecaca;
		color: #dc2626;
	}

	.warning-count {
		background: #fde68a;
		color: #92400e;
	}

	.banner-action {
		font-size: 12px;
		opacity: 0.8;
	}
`;
