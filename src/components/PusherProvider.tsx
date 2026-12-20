import Pusher from 'pusher-js';
import React, { useContext, useEffect, useRef } from 'react';
import AuthContext from '../context';

const PusherContext = React.createContext<Pusher | undefined>(undefined);
export const usePusher = () => useContext(PusherContext);

const SOKETI_APP_KEY = process.env.REACT_APP_SOKETI_APP_KEY!;
const SOKETI_HOST = process.env.REACT_APP_SOKETI_HOST!;
const SOKETI_PORT = Number(process.env.REACT_APP_SOKETI_PORT);
const SOKETI_SCHEME = process.env.REACT_APP_SOKETI_SCHEME || 'http';

export const PusherProvider: React.FC = (props) => {
  const { state: authContextState } = useContext(AuthContext);
  const clientRef = useRef<Pusher>();

  useEffect(() => {
    if (!clientRef.current) {
      try {
        clientRef.current = new Pusher(SOKETI_APP_KEY, {
          cluster: 'eu',
          wsHost: SOKETI_HOST,
          wsPort: SOKETI_PORT,
          wssPort: SOKETI_PORT,
          forceTLS: SOKETI_SCHEME === 'https',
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
      if (clientRef.current) {
        clientRef.current.disconnect();
      }
    };
  }, [clientRef]);

  return <PusherContext.Provider value={clientRef?.current}>{props.children}</PusherContext.Provider>;
};
