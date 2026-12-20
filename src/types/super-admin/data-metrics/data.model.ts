import { IDataMetricsActivityDetail } from './activity-detail.model';
import { IDataMetricsActivity } from './activity.model';
import { IDataMetricsBlock } from './block.model';
import { IDataMetricsGraphValues } from './graph-values.model';
import { IDataMetricsGraph } from './graph.model';

export interface IDataMetrics {
  activity: IDataMetricsActivity[];
  activity_detail: {
    [key: string]: IDataMetricsActivityDetail[];
  };
  blocks: IDataMetricsBlock[];
  graphs: IDataMetricsGraph[];
  graphs_values: {
    [key: string]: {
      [key: string]: IDataMetricsGraphValues;
    };
  };
}
