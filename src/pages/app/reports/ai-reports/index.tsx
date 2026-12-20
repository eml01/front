import TableView from '@/layouts/TableView';
import React from 'react';
import styled from 'styled-components';
import AssistantNotice from './components/assistant-notice';
import Header from './components/header';

interface Props {
  className?: string;
}

/**
 * La bêta du Copilot Opérationnel est terminée : ses capacités ont été fusionnées dans
 * l'Assistant IA. La page ne sert plus qu'à l'annoncer et à renvoyer vers l'Assistant.
 */
const AppReportsAiReporting: React.FC<Props> = ({ className }) => {
  return (
    <TableView className={className}>
      <Header />
      <AssistantNotice />
    </TableView>
  );
};

export default styled(AppReportsAiReporting)`
  padding-bottom: 30px;
`;
