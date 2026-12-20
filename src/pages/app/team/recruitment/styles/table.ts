import { css } from 'styled-components';
import rc from './tokens';

/**
 * The Recrutement design gives every list the same chrome: a grey-50 header
 * band over rows that breathe, separated by grey-150 hairlines, reading left to
 * right. Measured from the design and shared here so the offers, talent pool
 * and settings lists cannot drift apart.
 *
 * Drop it into a page's styled block: `${recruitmentTable}`.
 */
export const recruitmentTable = css`
  /* A phone reads these lists too. The cells lose the desktop breathing room
     and the table keeps a horizontal scroll of its own rather than pushing the
     page sideways, which is what breaks a mobile layout for good. Shared here
     so every list of the module folds the same way. */
  @media (max-width: 900px) {
    .ant-table-thead > tr > th,
    .ant-table-tbody > tr > td {
      padding: 10px 12px;
      font-size: 13px;
    }

    .ant-table-wrapper,
    .ant-table {
      max-width: 100%;
      overflow-x: auto;
    }

    .ant-table-pagination.ant-pagination {
      flex-wrap: wrap;
      row-gap: 6px;
    }
  }

  .ant-table-thead > tr > th {
    background: ${rc.surfaceAlt};
    border-bottom: 1px solid ${rc.line};
    padding: 12px 18px;
    font-size: 12px;
    font-weight: 600;
    color: ${rc.textMuted};
    /* The app theme centres header cells. */
    text-align: left;

    /* antd draws a divider between header cells; the design does not. */
    &::before {
      display: none;
    }
  }

  .ant-table-tbody > tr > td {
    padding: 14px 18px;
    border-bottom: 1px solid ${rc.line};
  }

  .ant-table-tbody > tr:last-child > td {
    border-bottom: none;
  }

  .ant-table-tbody > tr:hover > td {
    background: ${rc.surfaceAlt};
  }
`;

export default recruitmentTable;
