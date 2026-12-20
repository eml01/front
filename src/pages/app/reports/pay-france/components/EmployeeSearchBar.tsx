import { Input } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import React from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
	value: string;
	onChange: (value: string) => void;
	/** Narrower when the bar sits in a column header instead of the toolbar. */
	width?: number | string;
	size?: 'small' | 'middle' | 'large';
}

const EmployeeSearchBar: React.FC<Props> = ({ value, onChange, width = 280, size }) => {
	const { t } = useTranslation(undefined, { useSuspense: false });

	return (
		<Input
			prefix={<SearchOutlined />}
			placeholder={t('GLOBAL.SEARCH')}
			value={value}
			onChange={(e) => onChange(e.target.value)}
			allowClear
			size={size}
			style={{ width }}
		/>
	);
};

export default EmployeeSearchBar;
