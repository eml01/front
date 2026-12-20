import React, { FC, useEffect, useState } from 'react';
import moment from 'moment';
import styled from 'styled-components';
import TaskBlockEntry from './TaskBlockEntry';
import { Button } from 'antd';
import { useTranslation } from 'react-i18next';

export type Task = { taskTypeId: string | null; start: number | null; end: number | null };

type TasksBlockProps = {
  start: number | null;
  end: number | null;
  defaultTasks: Task[];
  onTasksChange: (tasks: Task[]) => void;
  className?: string;
};

const TasksBlock: FC<TasksBlockProps> = ({ start, end, defaultTasks, onTasksChange, className }) => {
  const { t } = useTranslation();
  const [tasks, setTasks] = useState<Task[]>(defaultTasks);
  const [timeSteps, setTimeSteps] = useState<number[]>([]);

  // Generate time steps in 15 min increments
  const getStepsBetweenRange = (minStart: number, maxEnd: number) => {
    const steps: number[] = [minStart];

    while (steps[steps.length - 1] + 900 <= maxEnd) {
      steps.push(steps[steps.length - 1] + 900);
    }

    return steps;
  };

  useEffect(() => {
    onTasksChange(tasks);
  }, [tasks]);

  // Shorten or remove tasks that are outside the given range
  useEffect(() => {
    const minStart = start || moment().startOf('day').unix();
    const maxEnd = end ? end : start ? moment.unix(start).endOf('day').unix() : moment().endOf('day').unix();

    setTimeSteps(getStepsBetweenRange(minStart, maxEnd));
    setTasks((prev) => {
      const newTasks: Task[] = [];

      prev.forEach((t) => {
        if ((t.start || Infinity) <= maxEnd && (t.end || 0) >= minStart) {
          newTasks.push({
            taskTypeId: t.taskTypeId,
            start: (t.start || Infinity) < minStart ? minStart : t.start,
            end: (t.end || 0) > maxEnd ? maxEnd : t.end,
          });
        }
      });

      return newTasks;
    });
  }, [start, end]);

  const onUpdateTask = (index: number, field: 'taskTypeId' | 'start' | 'end', value: number | string) => {
    setTasks((prev) => {
      const updatedTasks: Task[] = [];

      prev.forEach((t, i) => {
        updatedTasks.push(
          i === index
            ? {
                taskTypeId: field === 'taskTypeId' ? (value as string) : t.taskTypeId,
                start: field === 'start' ? (value as number) : t.start,
                end: field === 'end' ? (value as number) : t.end,
              }
            : t,
        );
      });

      return updatedTasks.sort((a, b) => {
        return a.start && b.start
          ? (a?.start || Infinity) - (b?.start || Infinity)
          : (a?.end || Infinity) - (b?.end || Infinity);
      });
    });
  };

  const onDeleteTask = (index: number) => {
    setTasks((prev) => prev.filter((t, i) => i !== index));
  };

  const onAddTask = () => {
    setTasks((prev) => [...prev, { taskTypeId: null, start: null, end: null }]);
  };

  return (
    <div className={className}>
      {tasks.map((task, index) => (
        <TaskBlockEntry
          key={index}
          index={index}
          task={task}
          tasks={tasks}
          timeSteps={timeSteps}
          onUpdateTask={onUpdateTask}
          onDeleteTask={onDeleteTask}
          start={start || moment().startOf('day').unix()}
        />
      ))}
      <Button type={'dashed'} onClick={onAddTask}>
        {t('TASKS.ADD_TASK')}
      </Button>
    </div>
  );
};

const TasksBlockStyled = styled(TasksBlock)`
  .task-entry-wrapper {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 10px;

    i {
      cursor: pointer;
    }

    .task-select {
      flex: 1;
    }

    .ant-select-auto-complete,
    .time-select {
      width: 15%;
    }

    .no-error {
      &.ant-select-status-error.ant-select:not(.ant-select-disabled):not(.ant-select-customize-input)
        .ant-select-selector {
        border-color: #e2e6ef !important;
      }
    }
  }

  .duration {
    display: none;
  }

  button {
    width: 100%;
  }
`;

export default TasksBlockStyled;
