import React from 'react';

export interface ISettingsListElement {
  label?: string | JSX.Element;
  description?: string;
  name?: any;
  rowStyle?: React.CSSProperties;
  style?: React.CSSProperties;
  element: any;
  elementBelow?: boolean;
  rules?: any;
  valuePropName?: string;
  className?: string;
  show?: boolean;
  shouldUpdate?: (prevValues: any, curValues: any) => boolean;
  elementAddon?: JSX.Element;
  showCallout?: boolean;
  callout?: JSX.Element;
  elementLeft?: boolean;
  newBadge?: string;
  width?: string;
}
