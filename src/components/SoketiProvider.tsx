import Echo from 'laravel-echo';
import React, { useContext, useEffect, useRef } from 'react';
import AuthContext from '../context';

const SoketiContext = React.createContext<Echo | undefined>(undefined);
export const useSoketi = () => useContext(SoketiContext);

const SOKETI_APP_KEY = process.env.REACT_APP_SOKETI_APP_KEY!;
const SOKETI_HOST = process.env.REACT_APP_SOKETI_HOST!;
const SOKETI_PORT = Number(process.env.REACT_APP_SOKETI_PORT);
const SOKETI_SCHEME = process.env.REACT_APP_SOKETI_SCHEME || 'http';

export const SoketiProvider: React.FC = (props) => {
  const { state: authContextState } = useContext(AuthContext);
  const echoRef = useRef<Echo>();

  useEffect(() => {
    if (!echoRef.current) {
      try {
        echoRef.current = new Echo({
          broadcaster: 'pusher',
          key: SOKETI_APP_KEY,
          wsHost: SOKETI_HOST,
          wsPort: SOKETI_PORT,
          wssPort: SOKETI_PORT,
          forceTLS: SOKETI_SCHEME === 'https',
          disableStats: false,
          authEndpoint: `${process.env.REACT_APP_API_URL!.slice(0, -4)}/broadcasting/auth`,
          auth: {
            headers: {
              Authorization: `Bearer ${authContextState.accessToken}`,
            },
          },
          enabledTransports: ['ws', 'wss'],
        });
      } catch (err) {
        console.log(err);
      }
    }

    return () => {
      if (echoRef.current) {
        echoRef.current.disconnect();
      }
    };
  }, [echoRef, authContextState.accessToken]);

  return <SoketiContext.Provider value={echoRef.current}>{props.children}</SoketiContext.Provider>;
};
