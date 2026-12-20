export interface ISettingsRoutes {
  [key: string]: {
    key: string;
    title: string | JSX.Element;
    icon: string;
    visible: boolean;
    hidden?: boolean;
    children?: {
      title: string | JSX.Element;
      route: string;
      component: React.ReactNode;
      visible: boolean;
      extra?: string;
      /** Entries of the same group sit together; a thin line separates two groups. */
      group?: string;
    }[];
    element?: {
      component: React.ReactNode;
      visible: boolean;
    };
  };
}
