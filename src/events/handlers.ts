import { client } from '@/ReactQueryProvider';
import { emit } from '@/events/bus';
import { notification } from 'antd';
import { defineHandlers, Handler } from './types';

export const handlersByChannel = defineHandlers({
  department: {
    badges: ((msg: { badges: unknown }, { dispatch }) => {
      dispatch({ type: 'SET_BADGES', payload: msg.badges });
    }) as Handler<{ badges: unknown }>,

    'ai-auto-planning-pending': (() => {
      emit('ai-auto-planning-pending');
    }) as Handler<void>,

    'ai-auto-planning-success': (({ data }: any) => {
      notification.success({ message: 'Auto planning success' });
      emit('ai-auto-planning-success', data);
    }) as Handler<void>,

    'ai-auto-planning-failed': (({ data }: any) => {
      emit('ai-auto-planning-failed', data);
    }) as Handler<void>,

    'ai-auto-report-pending': (({ reportId, data }: any) => {
      emit('ai-auto-report-pending', { reportId, data });
      client.invalidateQueries({ queryKey: ['get-ai-reports'] });
    }) as Handler<{ reportId?: string; data?: any }>,

    'ai-auto-report-success': (({ reportId, data }: any) => {
      emit('ai-auto-report-success', { reportId, data });
      client.invalidateQueries({ queryKey: ['get-ai-reports'] });
    }) as Handler<{ reportId?: string; data?: any }>,

    'ai-auto-report-failed': (({ reportId, data }: any) => {
      emit('ai-auto-report-failed', { reportId, data });
      client.invalidateQueries({ queryKey: ['get-ai-reports'] });
    }) as Handler<{ reportId?: string; data?: any }>,

    'hrSheet.validated': ((data: any) => {
      emit('hrSheet.validated', data);
    }) as Handler<any>,

    'odoo.turnoverImported': ((data: { date: string; value: number }) => {
      emit('odoo.turnoverImported', data);
    }) as Handler<{ date: string; value: number }>,

    'hrSheet.invalidated': ((data: any) => {
      emit('hrSheet.invalidated', data);
    }) as Handler<any>,
  },

  user: {
    'Illuminate\\Notifications\\Events\\BroadcastNotificationCreated': ((
      msg: string | { message?: string },
      { deptId, dispatch },
    ) => {
      const message = typeof msg === 'string' ? msg : msg?.message ?? 'Notification';
      if (deptId) notification.open({ message });
      dispatch({
        type: 'SET_BADGES',
        payload: (prev: any) => ({
          ...prev,
          notifications: { unread: (prev?.notifications?.unread || 0) + 1 },
        }),
      });
    }) as Handler<string | { message?: string }>,

    document_file_preview_generated: ((data: any) => {
      emit('document_file_preview_generated', data);
    }) as Handler<any>,
  },
});
