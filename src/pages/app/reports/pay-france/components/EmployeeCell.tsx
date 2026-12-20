import { Tooltip } from 'antd';
import React from 'react';
import styled from 'styled-components';

// Soft avatar colors based on initials
const AVATAR_COLORS = [
	{ bg: '#dbeafe', color: '#1e40af' },
	{ bg: '#fef3c7', color: '#92400e' },
	{ bg: '#dcfce7', color: '#166534' },
	{ bg: '#fce7f3', color: '#9d174d' },
	{ bg: '#e0e7ff', color: '#3730a3' },
	{ bg: '#ffedd5', color: '#9a3412' },
	{ bg: '#f3e8ff', color: '#6b21a8' },
	{ bg: '#ccfbf1', color: '#115e59' },
];

export const getAvatarColor = (name: string) => {
	let hash = 0;
	for (let i = 0; i < name.length; i++) {
		hash = name.charCodeAt(i) + ((hash << 5) - hash);
	}
	return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

// Firstname + lastname initials, falling back to the displayed name when the
// profile only carries a formatted full name.
export const getInitials = (firstname?: string, lastname?: string, fallback = ''): string => {
	const fromProfile = `${(firstname || '')[0] ?? ''}${(lastname || '')[0] ?? ''}`.trim();
	if (fromProfile) return fromProfile.toUpperCase();
	const words = fallback.trim().split(/\s+/).filter(Boolean);
	return `${words[0]?.[0] ?? ''}${words[1]?.[0] ?? ''}`.toUpperCase() || '?';
};

interface Props {
	className?: string;
	employeeId: number;
	name: string;
	firstname?: string;
	lastname?: string;
	category?: string;
	/** Also works in another store: the counters below cover all of it. */
	shared?: boolean;
	/** Opens the employee detail of the payroll report. */
	onOpen?: () => void;
}

const EmployeeCell: React.FC<Props> = ({
	className,
	employeeId,
	name,
	firstname,
	lastname,
	category,
	shared,
	onOpen,
}) => {
	const avatarColor = getAvatarColor(name);
	return (
		<div className={className} onClick={onOpen}>
			<Tooltip title="Voir le profil">
				<a
					className="profile-link"
					href={`/app/team/collaborators/${employeeId}/dashboard`}
					onClick={(e) => e.stopPropagation()}
				>
					<i className="icon-eye" />
				</a>
			</Tooltip>
			<span className="avatar" style={{ background: avatarColor.bg, color: avatarColor.color }}>
				{getInitials(firstname, lastname, name)}
			</span>
			<div className="employee-info">
				<span className="employee-link">
					{name}
					{shared && (
						<Tooltip title="Ce salarié travaille aussi dans un autre magasin. Ses compteurs couvrent toute son activité, pas seulement ce magasin.">
							<span className="shared-badge">multi-magasins</span>
						</Tooltip>
					)}
				</span>
				{category && <span className="employee-category">{category}</span>}
			</div>
		</div>
	);
};

export default styled(EmployeeCell)`
	display: flex;
	align-items: center;
	gap: 10px;
	cursor: ${({ onOpen }) => (onOpen ? 'pointer' : 'default')};

	.avatar {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 34px;
		height: 34px;
		border-radius: 50%;
		font-size: 12px;
		font-weight: 700;
		flex-shrink: 0;
	}

	.profile-link {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 24px;
		height: 24px;
		border-radius: 4px;
		color: #9ca3af;
		font-size: 13px;
		transition: all 0.15s;
		flex-shrink: 0;

		&:hover {
			color: #1890ff;
			background: #f0f5ff;
		}
	}

	.employee-info {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.employee-link {
		font-weight: 500;
		color: #262626;
		font-size: 13px;
	}

	.shared-badge {
		margin-left: 6px;
		padding: 0 5px;
		border-radius: 3px;
		background: #eff6ff;
		color: #1d4ed8;
		font-size: 10px;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.3px;
		white-space: nowrap;
	}

	.employee-category {
		font-size: 11px;
		color: #9ca3af;
		white-space: nowrap;
		line-height: 1.2;
	}
`;
