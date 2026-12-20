import { Tag } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { PeriodStatus } from '../types';

interface Props {
	status: PeriodStatus;
}

const STATUS_CONFIG: Record<PeriodStatus, { color: string; labelKey: string }> = {
	draft: { color: 'default', labelKey: 'GLOBAL.DRAFT' },
	locked: { color: 'orange', labelKey: 'GLOBAL.LOCKED' },
	exported: { color: 'green', labelKey: 'GLOBAL.EXPORTED' },
};

const PeriodStatusBadge: React.FC<Props> = ({ status }) => {
	const { t } = useTranslation(undefined, { useSuspense: false });
	const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.draft;

	return (
		<Tag color={config.color}>
			{t(config.labelKey)}
		</Tag>
	);
};

export default PeriodStatusBadge;
