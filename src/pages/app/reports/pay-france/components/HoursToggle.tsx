import { Switch } from 'antd';
import React from 'react';
import styled from 'styled-components';

interface Props {
	className?: string;
	isHHMM: boolean;
	onChange: (value: boolean) => void;
}

const HoursToggle: React.FC<Props> = ({ className, isHHMM, onChange }) => {
	return (
		<div className={className}>
			<span className={!isHHMM ? 'active' : ''}>Décimal</span>
			<Switch
				checked={isHHMM}
				onChange={onChange}
				size="small"
			/>
			<span className={isHHMM ? 'active' : ''}>hh:mm</span>
		</div>
	);
};

export default styled(HoursToggle)`
	display: inline-flex;
	align-items: center;
	gap: 8px;

	span {
		font-size: 12px;
		color: #999;
		transition: color 0.2s;

		&.active {
			color: #273140;
			font-weight: 600;
		}
	}
`;
