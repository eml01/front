import { useAppState } from '@/hooks/use-app-state';
import { minutesToHoursAndOrMinutes } from '@/utils';
import { Select } from 'antd';
import moment from 'moment/moment';
import React, { FC, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Task } from './TasksBlock';

type TaskBlockEntry = {
  index: number;
  start: number;
  task: Task;
  tasks: Task[];
  timeSteps: number[];
  onDeleteTask: (index: number) => void;
  onUpdateTask: (index: number, field: 'taskTypeId' | 'start' | 'end', value: string | number) => void;
};

const TaskBlockEntry: FC<TaskBlockEntry> = ({ index, start, task, tasks, timeSteps, onUpdateTask, onDeleteTask }) => {
  const { t } = useTranslation();
  const { tasks: availableTasks } = useAppState();

  const startTimeSteps = useMemo(() => {
    const unfilledTimeSteps = timeSteps.filter(
      (t) => !tasks.some((task, i) => index !== i && t >= (task?.start || Infinity) && t < (task?.end || 0)),
    );

    // Filter hours that have been filled already and hours before the previous task.
    if (tasks[index].end) {
      const taskEnd = tasks[index].end;
      const previousTaskEnd = tasks[index - 1]?.end || 0;
      return unfilledTimeSteps.filter((t) => t < taskEnd! && t >= previousTaskEnd);
    }

    return unfilledTimeSteps;
  }, [tasks, timeSteps, index]);

  const endTimeSteps = useMemo(() => {
    const unfilledTimeSteps = timeSteps.filter(
      (t) => !tasks.some((task, i) => index !== i && t > (task?.start || Infinity) && t < (task?.end || 0)),
    );

    // Filter hours that have been filled already and hours past the next task.
    if (tasks[index].start) {
      const taskStart = tasks[index].start;
      const nextTaskStart = tasks[index + 1]?.start || Infinity;
      return unfilledTimeSteps.filter((t) => t > taskStart! && t <= nextTaskStart);
    }

    return unfilledTimeSteps;
  }, [tasks, timeSteps, index]);

  const [startSearch, setStartSearch] = useState('');
  const [endSearch, setEndSearch] = useState('');

  const getOptionOnFilter = (value: string) => {
    if (/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) {
      return [
        {
          label: value,
          labelToFilter: value,
          value: moment
            .unix(start)
            .hours(parseInt(value.split(':')[0]))
            .minutes(parseInt(value.split(':')[1]))
            .unix(),
        },
      ];
    }

    return [];
  };

  return (
    <div className={'task-entry-wrapper'} key={`${index}_${task.start}`}>
      <Select
        showSearch
        optionFilterProp={'label'}
        value={task.taskTypeId}
        className={`task-select ${task.taskTypeId && 'no-error'}`}
        placeholder={t('GLOBAL.TASKS')}
        onChange={(e) => onUpdateTask(index, 'taskTypeId', e)}
        options={availableTasks.map((t) => ({
            value: t.id,
            label: t.name
        }))}
      />
      <Select
        placeholder={t('GLOBAL.START')}
        className={`time-select ${task.start && 'no-error'}`}
        showSearch
        autoClearSearchValue
        showArrow={false}
        optionFilterProp={'label'}
        onSearch={(v) => setStartSearch(v)}
        value={task.start ? moment.unix(task.start).format('HH:mm') : null}
        onSelect={(v) => {
          setStartSearch('');
          onUpdateTask(index, 'start', v);
        }}
        options={[
          ...startTimeSteps.map((t) => ({
            value: t,
            label: moment.unix(t).format('HH:mm'),
          })),
          ...(startSearch ? getOptionOnFilter(startSearch) : []),
        ]}
      />
      <Select
        placeholder={t('GLOBAL.END')}
        className={`time-select ${task.end && 'no-error'}`}
        showSearch
        autoClearSearchValue
        showArrow={false}
        optionFilterProp={'labelToFilter'}
        dropdownMatchSelectWidth={120}
        onSearch={(v) => setEndSearch(v)}
        value={task.end ? moment.unix(task.end).format('HH:mm') : null}
        onSelect={(v) => {
          setEndSearch('');
          onUpdateTask(index, 'end', v);
        }}
        options={[
          ...endTimeSteps.map((t, i) => ({
            value: t,
            labelToFilter: moment.unix(t).format('HH:mm'),
            label: (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{moment.unix(t).format('HH:mm')}</span>
                <span
                  className={'duration'}
                  style={{
                    color: 'grey',
                    fontStyle: 'italic',
                  }}
                >
                  ({minutesToHoursAndOrMinutes((i + 1) * 15)})
                </span>
              </div>
            ),
          })),
          ...(endSearch ? getOptionOnFilter(endSearch) : []),
        ]}
      />
      <i className={'icon-minus-circled'} onClick={() => onDeleteTask(index)} />
    </div>
  );
};

export default TaskBlockEntry;
