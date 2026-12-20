import React from 'react';
import { NavLink } from 'react-router-dom';
import styled from 'styled-components';

const LINKS = [
  { to: '/app/super-admin/ai-overview', label: 'Overview' },
  { to: '/app/super-admin/ai-knowledge', label: 'IA Quadrant' },
  { to: '/app/super-admin/ai-cost-breakdown', label: 'Cost Breakdown' },
  { to: '/app/super-admin/ai-usage', label: 'Usage' },
  { to: '/app/super-admin/ai-failures', label: 'Échecs' },
];

const Nav = styled.div`
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 16px;

  a {
    padding: 7px 14px;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 500;
    color: #4b5563;
    background: #fff;
    border: 1px solid #e6eaef;
    text-decoration: none;
    transition: all 0.15s ease;

    &:hover {
      border-color: #00a651;
      color: #00a651;
    }

    &.is-active {
      background: #00a651;
      color: #fff;
      border-color: #00a651;
    }
  }
`;

const AiSubNav: React.FC = () => (
  <Nav>
    {LINKS.map((l) => (
      <NavLink key={l.to} to={l.to} activeClassName="is-active">
        {l.label}
      </NavLink>
    ))}
  </Nav>
);

export default AiSubNav;
