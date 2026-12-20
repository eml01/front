import React from 'react';

export interface LeaveSyncIssue {
    employee_id: number;
    employee_name: string;
    messages: string[];
    help?: string | null;
}

export default function LeaveSyncIssues({ issues }: { issues: LeaveSyncIssue[] }) {
    return <div style={{ maxHeight: '45vh', overflowY: 'auto', marginTop: 12 }}>
        {issues.map((issue) => <section key={issue.employee_id} style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 6, padding: 16, marginBottom: 12, color: '#78350f' }}>
            <strong>{issue.employee_name}</strong>
            {issue.messages.map((text, index) => <p key={index} style={{ whiteSpace: 'pre-line', margin: '8px 0', lineHeight: 1.6 }}>
                {text.startsWith(issue.employee_name + ' : ') ? text.slice(issue.employee_name.length + 3) : text}
            </p>)}
            {issue.help && <p style={{ margin: '8px 0 0', lineHeight: 1.6 }}>{issue.help}</p>}
        </section>)}
    </div>;
}
