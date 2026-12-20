import React, { useContext, useEffect, useRef, useState } from 'react';
import TableView from '@/layouts/TableView';
import Header from './components/Header';
import { message, Modal, Table } from 'antd';
import axios from 'axios';
import DrawerTask from '@/pages/app/components/drawers/Task';
import { ITask } from '@/types/task.model';
import AppContext from '@/pages/app/context';
import { useTranslation } from 'react-i18next';
import colors from '@/styles/colors';
import { useTasksTable } from './hooks';
import { useAppState } from '@/hooks/use-app-state';

interface Props {
  className?: string;
}

const ManageTasks: React.FC<Props> = ({ className }) => {
  const { dispatch } = useContext(AppContext);
  const { loadingTasks, tasks } = useAppState();
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [filteredTasks, setFilteredTasks] = useState<ITask[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [activeTask, setActiveTask] = useState<ITask | null>(null);

  useEffect(() => {
    const filteredTasks = tasks.filter((task: any) => {
      return Object.keys(task).some((key) => {
        if (key === 'background') {
          return false;
        }
        if (typeof task[key] === 'string') {
          return task[key].toLowerCase().includes(searchTerm.toLowerCase());
        } else {
          return false;
        }
      });
    });
    setFilteredTasks(filteredTasks);
  }, [tasks, searchTerm]);

  const onWantToDelete = (taskId: string) => {
    Modal.confirm({
      title: t('GLOBAL.DELETION'),
      icon: null,
      content: t('TASKS.MODAL_DELETE_TASK.CONTENT'),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('GLOBAL.REMOVE'),
      okType: 'danger',
      onOk: () => {
        onDelete(taskId);
      },
      onCancel: () => {},
    });
  };

  const onDelete = (taskId: string) => {
    const tasksCopy = [...tasksRef.current];
    const index = tasksCopy.findIndex((task) => task.id === taskId);

    if (~index) {
      const tasksResult = [...tasksCopy];
      tasksResult.splice(index, 1);
      dispatch({
        type: 'SET_TASKS',
        payload: tasksResult,
      });
    }

    axios.delete(`${process.env.REACT_APP_API_URL}/v3/tasks/${taskId}`).catch((error) => {
      if (~index) {
        console.error(error);
        message.error(t('TASKS.MODAL_DELETE_TASK.MESSAGE_ERROR'));
        if (tasksCopy) {
          dispatch({
            type: 'SET_TASKS',
            payload: tasksCopy,
          });
        }
      }
    });
  };

  const onSearchChange = (e: React.ChangeEvent) => {
    const value = (e.target as HTMLInputElement).value;
    setSearchTerm(value);
  };

  const onSave = (result: ITask) => {
    const index = tasks.findIndex((task) => task.id === result.id);
    const tasksCopy = [...tasks];
    if (~index) {
      tasksCopy[index] = result;
      dispatch({
        type: 'SET_TASKS',
        payload: tasksCopy,
      });
    } else {
      tasksCopy.push(result);
      const tasksCopySorted = tasksCopy.sort((a, b) => {
        if (a.name!.toLowerCase() < b.name!.toLowerCase()) {
          return -1;
        }
        if (a.name!.toLowerCase() > b.name!.toLowerCase()) {
          return 1;
        }
        return 0;
      });
      dispatch({
        type: 'SET_TASKS',
        payload: tasksCopySorted,
      });
    }
  };

  const { columns } = useTasksTable((task) => setActiveTask(task), onWantToDelete);

  return (
    <React.Fragment>
      <h2>{t('GLOBAL.TASKS')}</h2>
      <span style={{ color: colors.grey }}>{t('SETTINGS.TASKS.MANAGE_TASKS.DESCRIPTION')}</span>
      <div style={{ backgroundColor: 'white', padding: 25, borderRadius: 10, marginTop: 25 }}>
        <TableView>
          <Header disabled={false} onSearchChange={onSearchChange} onCreate={() => setActiveTask({})} />
          <Table
            className={className}
            loading={loadingTasks}
            dataSource={filteredTasks}
            columns={columns}
            rowKey="id"
            pagination={false}
          />
        </TableView>
        <DrawerTask task={activeTask} visible={!!activeTask} onClose={() => setActiveTask(null)} onSave={onSave} />
      </div>
    </React.Fragment>
  );
};

export default ManageTasks;
