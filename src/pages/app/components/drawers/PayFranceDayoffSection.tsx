import { FileTextOutlined } from '@ant-design/icons';
import { Select } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
	initialCategory: string | null;
	onChange: (category: string | null) => void;
}

const PayFranceDayoffSection: React.FC<Props> = ({ initialCategory, onChange }) => {
	const { t } = useTranslation(undefined, { useSuspense: false });
	const [category, setCategory] = useState<string | null>(initialCategory);

	useEffect(() => {
		setCategory(initialCategory);
	}, [initialCategory]);

	useEffect(() => {
		onChange(category);
		// eslint-disable-next-line
	}, [category]);

	return (
		<Wrapper>
			<Banner>
				<FileTextOutlined style={{ fontSize: 18, color: '#2563eb' }} />
				<div>
					<BannerTitle>{t('PAY_FRANCE.DAYOFF_SECTION.TITLE')}</BannerTitle>
					<BannerSubtitle>{t('PAY_FRANCE.DAYOFF_SECTION.SUBTITLE')}</BannerSubtitle>
				</div>
			</Banner>

			<FieldRow>
				<FieldLabel>{t('PAY_FRANCE.DAYOFF_SECTION.CATEGORY_LABEL')}</FieldLabel>
				<Select
					value={category}
					onChange={(val) => setCategory(val)}
					allowClear
					onClear={() => setCategory(null)}
					style={{ width: 200 }}
					placeholder={t('PAY_FRANCE.DAYOFF_SECTION.CATEGORY_PLACEHOLDER')}
				>
					<Select.Option value="paid">{t('PAY_FRANCE.DAYOFF_SECTION.CATEGORY_PAID')}</Select.Option>
					<Select.Option value="unpaid">{t('PAY_FRANCE.DAYOFF_SECTION.CATEGORY_UNPAID')}</Select.Option>
					<Select.Option value="compensated">{t('PAY_FRANCE.DAYOFF_SECTION.CATEGORY_COMPENSATED')}</Select.Option>
				</Select>
			</FieldRow>
		</Wrapper>
	);
};

export default PayFranceDayoffSection;

const Wrapper = styled.div`
	margin-bottom: 24px;
`;

const Banner = styled.div`
	display: flex;
	align-items: flex-start;
	gap: 12px;
	padding: 12px 16px;
	background: #eff6ff;
	border-left: 4px solid #2563eb;
	border-radius: 4px;
	margin-bottom: 20px;
`;

const BannerTitle = styled.div`
	font-weight: 600;
	color: #2563eb;
	font-size: 14px;
`;

const BannerSubtitle = styled.div`
	color: #888;
	font-size: 12px;
	margin-top: 2px;
`;

const FieldRow = styled.div`
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-bottom: 16px;
`;

const FieldLabel = styled.span`
	font-weight: 500;
	font-size: 14px;
`;
