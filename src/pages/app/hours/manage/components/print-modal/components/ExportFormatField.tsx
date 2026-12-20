import { Form, Radio } from 'antd';
import React from 'react';

export const ExportFormatField = () => {
  return (
    <Form.Item name={'export_format'}>
      <Radio.Group defaultValue="pdf" size="large">
        <Radio.Button value="pdf">
          <i className={'icon-pdf-file'} />
          PDF
        </Radio.Button>
        <Radio.Button value="styleSheet">
          <i className={'icon-xls-file'} />
          XLSX
        </Radio.Button>
      </Radio.Group>
    </Form.Item>
  );
};
