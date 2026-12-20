import { Modal } from 'antd';
import i18next from 'i18next';
import React from 'react';

export type DefaultChange = {
  label: string;
  before: React.ReactNode;
  after: React.ReactNode;
};

export const confirmApplyDefaults = (changes: DefaultChange[]): Promise<boolean> => {
  const t = i18next.t.bind(i18next);

  return new Promise<boolean>((resolve) => {
    Modal.confirm({
      title: t('documents.contracts.apply-defaults.title'),
      width: 520,
      icon: null,
      content: (
        <div>
          <p>{t('documents.contracts.apply-defaults.content')}</p>
          <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 8 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e8e8e8' }}>
                <th style={{ textAlign: 'left', padding: '6px 8px', color: '#8c8c8c', fontWeight: 500 }}>
                  {t('documents.contracts.apply-defaults.field')}
                </th>
                <th style={{ textAlign: 'left', padding: '6px 8px', color: '#8c8c8c', fontWeight: 500 }}>
                  {t('documents.contracts.apply-defaults.before')}
                </th>
                <th style={{ textAlign: 'left', padding: '6px 8px', color: '#8c8c8c', fontWeight: 500 }}>
                  {t('documents.contracts.apply-defaults.after')}
                </th>
              </tr>
            </thead>
            <tbody>
              {changes.map((change, index) => (
                <tr key={index} style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '6px 8px' }}>{change.label}</td>
                  <td style={{ padding: '6px 8px', color: '#8c8c8c' }}>{change.before ?? '—'}</td>
                  <td style={{ padding: '6px 8px', fontWeight: 600 }}>{change.after ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ),
      okText: t('documents.contracts.apply-defaults.confirm'),
      cancelText: t('documents.contracts.apply-defaults.skip'),
      onOk: () => resolve(true),
      onCancel: () => resolve(false),
    });
  });
};
