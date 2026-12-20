import { Alert } from 'antd';
import styled from 'styled-components';

// Scope these colors to the France leave screens, including settings modals.
export default styled(Alert)`
    && {
        border-radius: 6px;
        margin-bottom: 16px;
    }
    &&.ant-alert-info {
        background: #eff6ff;
        border-color: #bfdbfe;
        color: #1e3a5f;
    }
    &&.ant-alert-warning {
        background: #fffbeb;
        border-color: #fde68a;
        color: #78350f;
    }
    &&.ant-alert-error {
        background: #fff1f2;
        border-color: #fecdd3;
        color: #881337;
    }
    .ant-alert-message, .ant-alert-description, .ant-alert-icon {
        color: inherit;
    }
`;
