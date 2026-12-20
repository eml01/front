import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import axios from 'axios';
import { message } from 'antd';
import ForgotPasswordPage from '.';

const push = jest.fn();

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'fr' } }),
  initReactI18next: { type: '3rdParty', init: () => undefined },
}));
jest.mock('axios', () => ({ post: jest.fn() }));
jest.mock('react-router-dom', () => ({
  useHistory: () => ({ push }),
  useLocation: () => ({ state: undefined }),
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  Link: ({ children }: any) => require('react').createElement('a', null, children),
}));
jest.mock('@/hoc/withQuote', () => ({ withQuote: (Component: any) => Component }));
jest.mock('@/utils', () => ({ handleError: jest.fn() }));

const post = axios.post as jest.Mock;
const API = process.env.REACT_APP_API_URL_V4;
const EMAIL = 'alex@shyfter.test';

beforeEach(() => {
  jest.clearAllMocks();
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: jest.fn().mockImplementation(() => ({
      matches: false,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    })),
  });
});

const askForCode = async () => {
  post.mockResolvedValueOnce({ data: { message: 'sent' } });
  render(<ForgotPasswordPage />);
  fireEvent.change(screen.getByPlaceholderText('GLOBAL.EMAIL'), { target: { value: ` ${EMAIL} ` } });
  fireEvent.click(screen.getByRole('button', { name: 'FORGOT_PASSWORD.SEND_CODE' }));
  await screen.findByText('FORGOT_PASSWORD.CODE_TITLE');
};

describe('forgot password by code (API v4)', () => {
  it('asks API v4 for a code, not a link, and moves to the code step', async () => {
    await askForCode();

    expect(post).toHaveBeenCalledWith(`${API}/forgot-password/code`, { email: EMAIL }, expect.anything());
    expect(screen.getByText(EMAIL)).toBeInTheDocument();
    expect(screen.getAllByTestId('code-box')).toHaveLength(6);
  });

  it('submits on the sixth digit and hands the token to /change-password outside the URL', async () => {
    await askForCode();
    post.mockResolvedValueOnce({ data: { token: 'reset-token' } });

    const field = screen.getByLabelText('FORGOT_PASSWORD.CODE_LABEL');
    fireEvent.change(field, { target: { value: '12345' } });
    expect(post).toHaveBeenCalledTimes(1);
    fireEvent.change(field, { target: { value: '123456' } });

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith('/change-password', { token: 'reset-token' });
    });
    expect(post).toHaveBeenLastCalledWith(
      `${API}/forgot-password/verify-code`,
      { email: EMAIL, code: '123456' },
      expect.anything(),
    );
  });

  it('keeps the digits of a pasted code and fills the boxes with them', async () => {
    await askForCode();
    post.mockResolvedValueOnce({ data: { token: 'reset-token' } });

    fireEvent.change(screen.getByLabelText('FORGOT_PASSWORD.CODE_LABEL'), {
      target: { value: 'Code : 735 104' },
    });

    const boxes = screen.getAllByTestId('code-box');
    expect(boxes[0]).toHaveTextContent('7');
    expect(boxes[5]).toHaveTextContent('4');
    await waitFor(() => {
      expect(post).toHaveBeenLastCalledWith(
        `${API}/forgot-password/verify-code`,
        { email: EMAIL, code: '735104' },
        expect.anything(),
      );
    });
  });

  it('says a wrong code is wrong and stays on the code step', async () => {
    await askForCode();
    post.mockRejectedValueOnce({ response: { status: 422 } });

    fireEvent.change(screen.getByLabelText('FORGOT_PASSWORD.CODE_LABEL'), { target: { value: '000000' } });

    expect(await screen.findByText('FORGOT_PASSWORD.CODE_INVALID')).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it('sends another code to the same address', async () => {
    await askForCode();
    post.mockResolvedValueOnce({ data: { message: 'sent' } });

    fireEvent.click(screen.getByRole('button', { name: 'FORGOT_PASSWORD.RESEND_CODE' }));

    expect(await screen.findByText('FORGOT_PASSWORD.CODE_RESENT')).toBeInTheDocument();
    expect(post).toHaveBeenLastCalledWith(`${API}/forgot-password/code`, { email: EMAIL }, expect.anything());
  });

  it('asks to wait a minute when the backend throttles', async () => {
    const error = jest.spyOn(message, 'error').mockImplementation(() => undefined as any);
    post.mockRejectedValueOnce({ response: { status: 429 } });
    render(<ForgotPasswordPage />);

    fireEvent.change(screen.getByPlaceholderText('GLOBAL.EMAIL'), { target: { value: EMAIL } });
    fireEvent.click(screen.getByRole('button', { name: 'FORGOT_PASSWORD.SEND_CODE' }));

    await waitFor(() => {
      expect(error).toHaveBeenCalledWith('FORGOT_PASSWORD.TOO_MANY_REQUESTS');
    });
    expect(screen.queryByText('FORGOT_PASSWORD.CODE_TITLE')).not.toBeInTheDocument();
  });
});
