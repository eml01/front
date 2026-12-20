import React, { useState } from 'react';
import Icon from '@/components/icon/Icon';
import { useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import styled from 'styled-components';

/**
 * Formats de réponse structurés de Shyftie (design system Shyfter 2026).
 * Le modèle émet, après ses phrases, un ou plusieurs blocs dans une clôture
 * ```shyftie { ...json } ```. Ce module découpe la réponse en segments
 * (prose / bloc) dans l'ordre d'écriture et rend chaque bloc avec le composant
 * de son format. Les styles réutilisent les tokens CSS définis sur le Drawer
 * parent (var(--accent), var(--fg-1)...).
 *
 * Le parsing est tolérant : plusieurs blocs, clôture ```json ou sans langage,
 * JSON brut sans clôture, plusieurs JSON dans une même clôture. Un bloc que
 * l'on n'arrive pas à parser est ABANDONNÉ : on ne montre jamais de JSON brut
 * à l'utilisateur.
 */

type Severity = 'red' | 'orange' | 'green';

type TableCell = string | number | { value: string | number; severity?: Severity };

export type ShyftieBlock =
  | { type: 'table'; title?: string; columns: { label: string; align?: 'left' | 'right' }[]; rows: TableCell[][]; truncated?: boolean }
  | { type: 'entityList'; items: { name: string; badge?: string }[] }
  | { type: 'calculation'; lines: { label: string; value: string; negative?: boolean }[]; total: { label: string; value: string }; rule?: { label: string } }
  | { type: 'chart'; bars: { label: string; value: number; valueLabel?: string; anomaly?: boolean }[]; note?: string }
  | { type: 'clarification'; options: { label: string; context?: string; badge?: string; send: string }[] }
  | { type: 'confirm'; actions: { label: string; send: string; variant?: 'primary' | 'danger' | 'ghost' }[] }
  | { type: 'link'; actions: { label: string; url: string; variant?: 'primary' | 'ghost'; external?: boolean }[] }
  | { type: 'help'; steps: string[]; source?: { label: string; url?: string }; action?: { label: string; url?: string } }
  | { type: 'refusal'; facts?: string[] }
  | { type: 'handoff'; summary?: string };

type BlockCallbacks = {
  onSend?: (text: string) => void;
  // Ouvre le chat support ; summary = résumé d'une ligne écrit par Shyftie pour l'équipe.
  onSupport?: (summary?: string) => void;
  onNavigate?: (url: string) => void;
  // false pour les anciennes réponses : leurs boutons confirm/clarification renverraient un
  // "Oui, supprime" qui s'appliquerait à la dernière proposition du modèle, pas à celle-ci.
  interactive?: boolean;
};

export type ShyftieSegment = { kind: 'prose'; text: string } | { kind: 'block'; block: ShyftieBlock };

const BLOCK_TYPES = [
  'table',
  'entityList',
  'calculation',
  'chart',
  'clarification',
  'confirm',
  'link',
  'help',
  'refusal',
  'handoff',
];

/** Clôture de code, avec ou sans langage : ```shyftie, ```json, ``` */
const FENCE_SOURCE = '```[ \\t]*([A-Za-z0-9_+-]*)[ \\t]*\\r?\\n?([\\s\\S]*?)```';

/** Début d'un bloc Shyftie écrit en JSON (dans une clôture ou en brut). */
const blockStartRegex = () => new RegExp(`\\{\\s*"type"\\s*:\\s*"(?:${BLOCK_TYPES.join('|')})"`, 'g');

function toBlock(raw: string): ShyftieBlock | null {
  const text = raw.trim();
  if (!text.startsWith('{')) {
    return null;
  }
  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed.type === 'string' && BLOCK_TYPES.includes(parsed.type)) {
      return parsed as ShyftieBlock;
    }
  } catch {
    // JSON invalide ou tronqué (streaming en cours).
  }
  return null;
}

/** Index de fin de l'objet JSON qui commence à `start` (-1 si non refermé). */
function findObjectEnd(text: string, start: number): number {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i += 1) {
    const char = text[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === '\\') {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }
    if (char === '"') {
      inString = true;
    } else if (char === '{') {
      depth += 1;
    } else if (char === '}') {
      depth -= 1;
      if (depth === 0) {
        return i + 1;
      }
    }
  }
  return -1;
}

function pushProse(target: ShyftieSegment[], raw: string): void {
  const text = normalizeProse(raw);
  if (text) {
    target.push({ kind: 'prose', text });
  }
}

/** Extrait les blocs écrits en JSON brut au milieu du texte (modèle qui oublie la clôture). */
function splitBareBlocks(input: string): { parts: ShyftieSegment[]; incomplete: boolean } {
  const parts: ShyftieSegment[] = [];
  const regex = blockStartRegex();
  let cursor = 0;
  let match = regex.exec(input);
  while (match) {
    const end = findObjectEnd(input, match.index);
    if (end === -1) {
      // JSON encore en cours de streaming : on coupe ici plutôt que d'afficher du JSON brut.
      pushProse(parts, input.slice(cursor, match.index));
      return { parts, incomplete: true };
    }
    const block = toBlock(input.slice(match.index, end));
    if (block) {
      let before = input.slice(cursor, match.index);
      let after = end;
      // JSON entouré de backticks inline : on retire la paire pour ne pas les afficher.
      if (before.endsWith('`') && input[end] === '`') {
        before = before.slice(0, -1);
        after = end + 1;
      }
      pushProse(parts, before);
      parts.push({ kind: 'block', block });
      cursor = after;
    }
    regex.lastIndex = end;
    match = regex.exec(input);
  }
  pushProse(parts, input.slice(cursor));
  return { parts, incomplete: false };
}

/**
 * Découpe la réponse en segments prose / bloc, dans l'ordre d'écriture du modèle.
 * `incomplete` = un bloc est encore en cours de streaming (rien à afficher pour lui).
 */
export function parseShyftieContent(content: string): { segments: ShyftieSegment[]; incomplete: boolean } {
  const segments: ShyftieSegment[] = [];
  let incomplete = false;
  const fences = new RegExp(FENCE_SOURCE, 'g');
  let cursor = 0;
  let match = fences.exec(content);

  const appendProse = (raw: string) => {
    const { parts, incomplete: partial } = splitBareBlocks(raw);
    segments.push(...parts);
    incomplete = incomplete || partial;
  };

  while (match) {
    appendProse(content.slice(cursor, match.index));
    cursor = match.index + match[0].length;

    const language = (match[1] || '').toLowerCase();
    const body = match[2] || '';
    const block = toBlock(body);
    if (block) {
      segments.push({ kind: 'block', block });
    } else if (language === 'shyftie' || blockStartRegex().test(body)) {
      // Bloc annoncé mais JSON invalide, tronqué, ou plusieurs objets dans la même
      // clôture : on récupère ce qui est parsable et on jette le reste.
      segments.push(...splitBareBlocks(body).parts.filter((part) => part.kind === 'block'));
    } else {
      // Vraie clôture de code (le modèle n'est pas censé en produire) : on la garde.
      pushProse(segments, match[0]);
    }
    match = fences.exec(content);
  }

  const tail = content.slice(cursor);
  const openIdx = tail.indexOf('```');
  if (openIdx === -1) {
    appendProse(tail);
  } else {
    // Clôture ouverte non refermée : le bloc est encore en cours de streaming.
    appendProse(tail.slice(0, openIdx));
    incomplete = true;
  }

  return { segments, incomplete };
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

const severityColors: Record<Severity, { bg: string; fg: string }> = {
  red: { bg: '#FDECEC', fg: '#E0413F' },
  orange: { bg: '#FDF3E7', fg: '#F59E5C' },
  green: { bg: '#ECFFF6', fg: '#00A651' },
};

const Cell: React.FC<{ cell: TableCell; align?: 'left' | 'right' }> = ({ cell, align }) => {
  if (cell !== null && typeof cell === 'object') {
    const c = severityColors[cell.severity || 'green'];
    return (
      <Pill style={{ background: c.bg, color: c.fg }}>{cell.value}</Pill>
    );
  }
  return <PlainCell $align={align}>{cell}</PlainCell>;
};

const HELP_LANGS = ['fr', 'nl', 'en', 'es'];

/** URL fournie par le modèle utilisable dans un lien : http(s) uniquement, sinon null. Le modèle
 *  peut être influencé par un document (RAG) ou par la question : un "javascript:" posé dans un
 *  href s'exécutait au clic (React 17 ne fait qu'avertir). */
export function safeExternalUrl(url?: string): string | null {
  if (!url) {
    return null;
  }
  try {
    const parsed = new URL(url, window.location.origin);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
  } catch (error) {
    return null;
  }
}

/** Lien de la source citée : l'URL fournie par le modèle, sinon une recherche dans le
 *  centre d'aide Shyfter (Crisp) avec le libellé, dans la langue de l'utilisateur. */
function sourceHref(source: { label: string; url?: string }, lang?: string): string {
  const url = safeExternalUrl(source.url);
  if (url) {
    return url;
  }
  const l = lang && HELP_LANGS.includes(lang) ? lang : 'fr';
  return `https://help.shyfter.com/${l}/search?q=${encodeURIComponent(source.label || '')}`;
}

/** Liens du texte : nouvel onglet (sinon le clic quittait l'application). */
function MarkdownLink({ href, children }: { href?: string; children?: React.ReactNode }) {
  const url = safeExternalUrl(href);
  if (!url) {
    return <>{children}</>;
  }
  return (
    <a href={url} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

// Lignes d'un tableau affichées avant le bouton "Afficher tout".
const TABLE_PREVIEW_ROWS = 6;

const ShyftieBlockView: React.FC<{ block: ShyftieBlock; lang?: string } & BlockCallbacks> = ({
  block,
  lang,
  onSend,
  onSupport,
  onNavigate,
  interactive = true,
}) => {
  const { t } = useTranslation();
  // Seul le tableau se replie. Avant, les lignes au-delà de la 6e disparaissaient sans le dire.
  const [showAllRows, setShowAllRows] = useState(false);

  if (block.type === 'table') {
    const cols = block.columns || [];
    const rows = block.rows || [];
    return (
      <Card>
        {block.title && <CardTitle>{block.title}</CardTitle>}
        <Table style={{ gridTemplateColumns: cols.map((_, i) => (i === 0 ? '1fr' : 'auto')).join(' ') }}>
          <TableHead>
            {cols.map((col, i) => (
              <HeadCell key={i} style={{ textAlign: col.align || (i === 0 ? 'left' : 'right') }}>
                {col.label}
              </HeadCell>
            ))}
          </TableHead>
          {(showAllRows ? rows : rows.slice(0, TABLE_PREVIEW_ROWS)).map((row, r) => (
            <TableRow key={r}>
              {row.map((cell, c) => (
                <Cell key={c} cell={cell} align={cols[c]?.align || (c === 0 ? 'left' : 'right')} />
              ))}
            </TableRow>
          ))}
        </Table>
        {!showAllRows && rows.length > TABLE_PREVIEW_ROWS && (
          <ShowAllRows type="button" onClick={() => setShowAllRows(true)}>
            {t('AI_AGENT.BLOCKS.SHOW_ALL_ROWS', { count: rows.length })}
          </ShowAllRows>
        )}
        {block.truncated && <Truncated>Liste tronquée — exportez pour tout voir.</Truncated>}
      </Card>
    );
  }

  if (block.type === 'entityList') {
    return (
      <Card>
        {(block.items || []).map((item, i) => (
          <EntityRow key={i}>
            <EntityAvatar>{initials(item.name)}</EntityAvatar>
            <EntityName>{item.name}</EntityName>
            {item.badge && <EntityBadge>{item.badge}</EntityBadge>}
          </EntityRow>
        ))}
      </Card>
    );
  }

  if (block.type === 'calculation') {
    return (
      <Card>
        {(block.lines || []).map((line, i) => (
          <CalcLine key={i}>
            <span>{line.label}</span>
            <CalcValue $negative={line.negative}>
              {line.negative ? '− ' : ''}
              {line.value}
            </CalcValue>
          </CalcLine>
        ))}
        <CalcTotal>
          <span>{block.total?.label}</span>
          <strong>{block.total?.value}</strong>
        </CalcTotal>
        {block.rule && (
          <RuleLink>
            <Icon icon={['fas', 'file-lines']} />
            Règle appliquée : <strong>{block.rule.label}</strong>
          </RuleLink>
        )}
      </Card>
    );
  }

  if (block.type === 'chart') {
    const max = Math.max(1, ...(block.bars || []).map((b) => b.value));
    return (
      <Card>
        {(block.bars || []).map((bar, i) => (
          <ChartRow key={i}>
            <ChartLabel>{bar.label}</ChartLabel>
            <ChartTrack>
              <ChartFill style={{ width: `${(bar.value / max) * 100}%`, background: bar.anomaly ? '#F59E5C' : 'var(--accent)' }} />
            </ChartTrack>
            <ChartValue>{bar.valueLabel ?? bar.value}</ChartValue>
          </ChartRow>
        ))}
        {block.note && <Truncated>{block.note}</Truncated>}
      </Card>
    );
  }

  if (block.type === 'clarification') {
    return (
      <OptionList>
        {(block.options || []).map((opt, i) => (
          <OptionBtn key={i} type="button" disabled={!interactive} onClick={() => onSend && onSend(opt.send)}>
            <OptionMain>
              <OptionName>{opt.label}</OptionName>
              {opt.context && <OptionContext>{opt.context}</OptionContext>}
            </OptionMain>
            {opt.badge && <OptionBadge>{opt.badge}</OptionBadge>}
          </OptionBtn>
        ))}
      </OptionList>
    );
  }

  if (block.type === 'confirm') {
    return (
      <ConfirmRow>
        {(block.actions || []).map((action, i) => (
          <ConfirmBtn
            key={i}
            type="button"
            $variant={action.variant || 'primary'}
            disabled={!interactive}
            onClick={() => onSend && onSend(action.send)}
          >
            {action.label}
          </ConfirmBtn>
        ))}
      </ConfirmRow>
    );
  }

  if (block.type === 'link') {
    return (
      <ConfirmRow>
        {(block.actions || []).map((action, i) => {
          const external = action.external || /^https?:\/\//i.test(action.url);
          if (external) {
            const url = safeExternalUrl(action.url);
            if (!url) {
              return null;
            }
            return (
              <ConfirmBtn
                key={i}
                as="a"
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                $variant={action.variant === 'ghost' ? 'ghost' : 'primary'}
              >
                {action.label}
                <Icon icon={['fas', 'arrow-up-right-from-square']} />
              </ConfirmBtn>
            );
          }
          return (
            <ConfirmBtn
              key={i}
              type="button"
              $variant={action.variant === 'ghost' ? 'ghost' : 'primary'}
              onClick={() => onNavigate && onNavigate(action.url)}
            >
              {action.label}
              <Icon icon={['fas', 'arrow-right']} />
            </ConfirmBtn>
          );
        })}
      </ConfirmRow>
    );
  }

  if (block.type === 'help') {
    return (
      <Card>
        <Steps>
          {(block.steps || []).map((step, i) => (
            <StepRow key={i}>
              <StepNum>{i + 1}</StepNum>
              <StepText>{step}</StepText>
            </StepRow>
          ))}
        </Steps>
        {block.source && (
          <Source
            as="a"
            href={sourceHref(block.source, lang)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon icon={['far', 'circle-question']} />
            Source : <strong>{block.source.label}</strong>
            <Icon icon={['fas', 'arrow-up-right-from-square']} />
          </Source>
        )}
        <ActionBar>
          {/* Sans URL valide, pas de bouton : il n'avait aucune action au clic. */}
          {block.action && safeExternalUrl(block.action.url) && (
            <DarkBtn as="a" href={safeExternalUrl(block.action.url) || undefined} target="_blank" rel="noopener noreferrer">
              {block.action.label}
            </DarkBtn>
          )}
          {onSupport && (
            <GhostBtn type="button" onClick={() => onSupport()}>
              {t('AI_AGENT.SUPPORT.HANDOFF_BUTTON')}
            </GhostBtn>
          )}
        </ActionBar>
      </Card>
    );
  }

  if (block.type === 'refusal') {
    return (
      <div>
        {block.facts && block.facts.length > 0 && (
          <Card>
            {block.facts.map((fact, i) => (
              <FactRow key={i}>
                <Icon icon={['fas', 'circle-check']} />
                <span>{fact}</span>
              </FactRow>
            ))}
          </Card>
        )}
        {onSupport && (
          <ActionBar style={{ marginTop: block.facts && block.facts.length ? 12 : 0 }}>
            <DarkBtn type="button" onClick={() => onSupport()}>
              {t('AI_AGENT.SUPPORT.FORWARD_BUTTON')}
            </DarkBtn>
          </ActionBar>
        )}
      </div>
    );
  }

  if (block.type === 'handoff') {
    // Passage à l'équipe : Shyftie ne peut pas traiter la demande (humain, facturation, bug).
    if (!onSupport) {
      return null;
    }
    return (
      <ConfirmRow>
        <ConfirmBtn type="button" $variant="primary" onClick={() => onSupport(block.summary)}>
          <Icon icon={['far', 'comment-dots']} />
          {t('AI_AGENT.SUPPORT.HANDOFF_BUTTON')}
        </ConfirmBtn>
      </ConfirmRow>
    );
  }

  return null;
};

/**
 * Nettoie le texte avant rendu markdown pour éviter les "espaces en trop" :
 * - retire les espaces/tabs en fin de ligne (2 espaces finaux = saut de ligne <br> en GFM,
 *   ce qui crée des blancs verticaux parasites entre les phrases) ;
 * - réduit 3+ lignes vides consécutives à une seule séparation de paragraphe.
 */
function normalizeProse(prose: string): string {
  return prose
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Isole le rendu d'un bloc : seule la forme `type` est validée au parsing, donc un bloc mal
 * formé par le modèle (champ manquant, chaîne au lieu d'une liste) levait une erreur de rendu
 * qui remontait jusqu'à l'ErrorBoundary racine et faisait tomber toute l'application.
 * `resetKey` relance le rendu quand le bloc change.
 */
class BlockBoundary extends React.Component<{ fallback: React.ReactNode; resetKey: string }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    // eslint-disable-next-line no-console
    console.warn('Shyftie block render failed', error);
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (this.state.failed && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ failed: false });
    }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export const ShyftieAnswer: React.FC<{ content: string; lang?: string } & BlockCallbacks> = ({
  content,
  lang,
  onSend,
  onSupport,
  onNavigate,
  interactive = true,
}) => {
  const { t } = useTranslation();
  const { segments } = parseShyftieContent(content);
  return (
    <AnswerRoot>
      {segments.map((segment, i) =>
        segment.kind === 'prose' ? (
          <Prose key={i}>
            {/* Pas d'images : une image se charge sans clic, donc une URL injectée (document RAG,
                question) pouvait faire sortir des données. */}
            <ReactMarkdown remarkPlugins={[remarkGfm]} disallowedElements={['img']} unwrapDisallowed components={{ a: MarkdownLink }}>
              {segment.text}
            </ReactMarkdown>
          </Prose>
        ) : (
          <BlockWrap key={i}>
            <BlockBoundary
              resetKey={JSON.stringify(segment.block)}
              fallback={<BlockError>{t('AI_AGENT.ERRORS.BLOCK_RENDER')}</BlockError>}
            >
              <ShyftieBlockView
                block={segment.block}
                lang={lang}
                onSend={onSend}
                onSupport={onSupport}
                onNavigate={onNavigate}
                interactive={interactive}
              />
            </BlockBoundary>
          </BlockWrap>
        ),
      )}
    </AnswerRoot>
  );
};

/* ---- styles (tokens hérités du Drawer parent) ---- */

/* Espace uniforme entre les segments (prose et blocs alternés). */
const AnswerRoot = styled.div`
  > * + * {
    margin-top: 12px;
  }
`;

const Prose = styled.div`
  font-size: 13px;
  font-weight: 300;
  line-height: 1.55;
  color: var(--fg-1);

  > :first-child {
    margin-top: 0;
  }
  > :last-child {
    margin-bottom: 0;
  }
  p {
    margin: 0 0 4px;
  }
  strong {
    font-weight: 600;
  }
  ul,
  ol {
    margin: 4px 0;
    padding-left: 18px;
  }
  li {
    margin: 0;
  }
  li + li {
    margin-top: 3px;
  }
  li > p {
    margin: 0;
  }
  h1,
  h2,
  h3,
  h4 {
    font-size: 13px;
    font-weight: 600;
    margin: 6px 0 3px;
  }
  a {
    color: var(--shy-green-dark);
    text-decoration: underline;
  }
  code {
    background: var(--grey-100);
    padding: 1px 4px;
    border-radius: 4px;
    font-size: 12px;
  }
  pre {
    margin: 6px 0;
    padding: 8px 10px;
    background: var(--grey-100);
    border-radius: 6px;
    font-size: 12px;
    overflow-x: auto;
  }
  pre code {
    background: none;
    padding: 0;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 8px 0;
    font-size: 12.5px;
  }
  th,
  td {
    border: 1px solid var(--border-1);
    padding: 6px 8px;
    text-align: left;
  }
  th {
    background: var(--grey-50);
    font-weight: 600;
  }
`;

const BlockWrap = styled.div``;

const Card = styled.div`
  border: 1px solid var(--border-1);
  border-radius: 12px;
  overflow: hidden;
  background: #fff;
`;

const CardTitle = styled.div`
  padding: 9px 12px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--fg-3);
  background: var(--grey-50);
  border-bottom: 1px solid var(--border-1);
`;

const Table = styled.div`
  display: grid;
`;

const TableHead = styled.div`
  display: contents;

  & > * {
    background: var(--grey-50);
    border-bottom: 1px solid var(--border-1);
    padding: 8px 11px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--fg-3);
  }
`;

const HeadCell = styled.div``;

const TableRow = styled.div`
  display: contents;

  & > * {
    padding: 9px 11px;
    border-bottom: 1px solid var(--border-1);
    display: flex;
    align-items: center;
  }
  &:last-child > * {
    border-bottom: none;
  }
`;

const PlainCell = styled.div<{ $align?: 'left' | 'right' }>`
  font-size: 12.5px;
  font-weight: ${(p) => (p.$align === 'right' ? 300 : 600)};
  color: var(--fg-1);
  justify-content: ${(p) => (p.$align === 'right' ? 'flex-end' : 'flex-start')};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Pill = styled.span`
  display: inline-flex;
  align-items: center;
  padding: 2px 6px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
`;

const Truncated = styled.div`
  padding: 8px 12px;
  font-size: 11.5px;
  font-weight: 300;
  color: var(--fg-3);
  border-top: 1px solid var(--border-1);
`;

const ShowAllRows = styled.button`
  display: block;
  width: 100%;
  padding: 8px 12px;
  border: none;
  border-top: 1px solid var(--border-1);
  background: none;
  color: var(--accent);
  font-size: 12px;
  font-weight: 600;
  text-align: left;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
`;

const BlockError = styled.div`
  padding: 8px 12px;
  border: 1px dashed var(--border-1);
  border-radius: 8px;
  font-size: 12px;
  font-weight: 300;
  color: var(--fg-3);
`;

const EntityRow = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--border-1);

  &:last-child {
    border-bottom: none;
  }
`;

const EntityAvatar = styled.div`
  width: 26px;
  height: 26px;
  border-radius: 999px;
  background: #d6fbe8;
  color: #00A651;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10.5px;
  font-weight: 600;
  flex-shrink: 0;
`;

const EntityName = styled.div`
  flex: 1;
  font-size: 13px;
  font-weight: 600;
  color: var(--fg-1);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const EntityBadge = styled.span`
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--grey-100);
  color: var(--fg-2);
  font-size: 11px;
  font-weight: 600;
  flex-shrink: 0;
`;

const CalcLine = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 12px;
  border-bottom: 1px solid var(--border-1);
  font-size: 12.5px;
  font-weight: 300;
  color: var(--fg-1);
`;

const CalcValue = styled.span<{ $negative?: boolean }>`
  font-weight: 600;
  color: ${(p) => (p.$negative ? '#E0413F' : 'var(--fg-1)')};
`;

const CalcTotal = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  background: var(--shy-green-light, #ecfff6);
  font-size: 13px;
  font-weight: 600;
  color: var(--fg-1);

  strong {
    font-size: 15px;
  }
`;

const RuleLink = styled.div`
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 9px 11px;
  border-top: 1px solid var(--border-1);
  font-size: 12px;
  font-weight: 300;
  color: var(--fg-2);

  strong {
    font-weight: 600;
    color: var(--fg-1);
  }
`;

const ChartRow = styled.div`
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 7px 12px;

  &:first-child {
    padding-top: 11px;
  }
  &:last-child {
    padding-bottom: 11px;
  }
`;

const ChartLabel = styled.div`
  width: 70px;
  font-size: 11.5px;
  font-weight: 300;
  color: var(--fg-2);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex-shrink: 0;
`;

const ChartTrack = styled.div`
  flex: 1;
  height: 16px;
  border-radius: 3px;
  background: var(--grey-100);
  overflow: hidden;
`;

const ChartFill = styled.div`
  height: 100%;
  border-radius: 3px;
`;

const ChartValue = styled.div`
  width: 44px;
  text-align: right;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--fg-1);
  flex-shrink: 0;
`;

/* ---- clarification ---- */
const OptionList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 7px;
`;

const OptionBtn = styled.button`
  display: flex;
  align-items: center;
  gap: 10px;
  text-align: left;
  padding: 10px 12px;
  border: 1px solid var(--border-1);
  border-radius: 8px;
  background: #fff;
  cursor: pointer;
  transition: background 150ms ease;

  &:hover {
    background: var(--grey-50);
  }

  &:disabled {
    opacity: 0.45;
    cursor: default;
    background: #fff;
  }
`;

const OptionMain = styled.div`
  flex: 1;
  min-width: 0;
`;

const OptionName = styled.div`
  font-size: 12.5px;
  font-weight: 600;
  color: var(--fg-1);
`;

const OptionContext = styled.div`
  font-size: 11.5px;
  font-weight: 300;
  color: var(--fg-2);
  margin-top: 1px;
`;

const OptionBadge = styled.span`
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--shy-green-light, #ecfff6);
  color: var(--shy-green-dark, #00a651);
  font-size: 10.5px;
  font-weight: 600;
  flex-shrink: 0;
`;

/* ---- confirm (boutons de réponse rapide : Oui / Non / Approuver...) ---- */
const ConfirmRow = styled.div`
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
`;

const ConfirmBtn = styled.button<{ $variant: 'primary' | 'danger' | 'ghost' }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 36px;
  padding: 0 16px;
  border: 1px solid transparent;
  text-decoration: none;
  border-radius: 8px;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: filter 150ms ease, background 150ms ease;

  ${(p) =>
    p.$variant === 'danger'
      ? `background: #E0413F; color: #fff; &:hover { filter: brightness(0.94); }`
      : p.$variant === 'ghost'
      ? `background: #fff; color: var(--fg-2); border-color: var(--border-1); &:hover { background: var(--grey-50); }`
      : `background: var(--shy-green-dark, #00A651); color: #fff; &:hover { filter: brightness(0.94); }`}

  &:disabled {
    opacity: 0.45;
    cursor: default;
    filter: none;
  }
`;

/* ---- help ---- */
const Steps = styled.div`
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding: 12px;
`;

const StepRow = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 10px;
`;

const StepNum = styled.div`
  width: 19px;
  height: 19px;
  border-radius: 999px;
  background: var(--shy-green-light, #ecfff6);
  color: var(--shy-green-dark, #00a651);
  font-size: 10.5px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 1px;
`;

const StepText = styled.div`
  font-size: 12.5px;
  font-weight: 300;
  line-height: 1.55;
  color: var(--fg-1);

  strong {
    font-weight: 600;
  }
`;

const Source = styled.div`
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 9px 11px;
  border-top: 1px solid var(--border-1);
  background: var(--grey-50);
  font-size: 12px;
  font-weight: 300;
  color: var(--fg-2);
  text-decoration: none;

  strong {
    font-weight: 600;
    color: var(--fg-1);
  }
`;

const ActionBar = styled.div`
  display: flex;
  gap: 8px;
  padding: 11px 12px;
  border-top: 1px solid var(--border-1);
  flex-wrap: wrap;
`;

const DarkBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 13px;
  border: none;
  border-radius: 8px;
  background: var(--shy-green-dark, #00a651);
  color: #fff;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  text-decoration: none;
`;

const GhostBtn = styled.button`
  display: inline-flex;
  align-items: center;
  height: 32px;
  padding: 0 10px;
  border: none;
  background: transparent;
  color: var(--fg-2);
  font-size: 12.5px;
  font-weight: 300;
  cursor: pointer;

  &:hover {
    color: var(--fg-1);
    text-decoration: underline;
  }
`;

/* ---- refusal ---- */
const FactRow = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 9px 12px;
  border-bottom: 1px solid var(--border-1);
  font-size: 12.5px;
  font-weight: 300;
  color: var(--fg-1);

  &:last-child {
    border-bottom: none;
  }

  i {
    margin-top: 2px;
    color: var(--shy-green-dark, #00a651);
  }
`;
