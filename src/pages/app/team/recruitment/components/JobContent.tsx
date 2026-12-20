import Icon from '@/components/icon/Icon';
import { JobContentSource } from '@/pages/app/team/recruitment/types/jobs';
import { jobLines, jobParagraphs, looksLikeHtml, sanitizeHtml } from '@/pages/app/team/recruitment/utils/jobContent';
import colors from '@/styles/colors';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

export const IconChip: React.FC<{ icon: React.ReactNode }> = ({ icon }) => (
  <span className="icon-chip-root">{icon}</span>
);

export const SecLabel: React.FC<{ icon: React.ReactNode; children: React.ReactNode }> = ({ icon, children }) => (
  <div className="sec-label-root">
    <IconChip icon={icon} />
    {children}
  </div>
);

export const JobDivider: React.FC = () => <div className="divider" />;

const DotList: React.FC<{ items: string[] }> = ({ items }) => (
  <ul className="list">
    {items.map((it, i) => (
      <li className="list-item" key={`${i}-${it}`}>
        <span className="bullet" />
        <span className="item-text">{it}</span>
      </li>
    ))}
  </ul>
);

type JobContentSource = {
  description?: string | null;
  requirements?: string | null;
  responsibilities?: string | null;
  benefits?: string | null;
  conclusion?: string | null;
};

type SectionSpec = {
  key: string;
  value?: string | null;
  label: string;
  icon: React.ReactNode;
  // How to render legacy plain text: as paragraphs, or split into a bullet list.
  fallback: 'paragraphs' | 'list';
};

const JobContentSections: React.FC<JobContentSource & { className?: string }> = ({
  description,
  requirements,
  responsibilities,
  benefits,
  conclusion,
  className,
}) => {
  const { t } = useTranslation('recruitment');

  // Every section is authored in the rich text editor, so a stored value is HTML.
  // Jobs written before that still hold plain text, hence the per-section fallback.
  const specs: SectionSpec[] = [
    {
      key: 'desc',
      value: description,
      label: 'JOBS.FORM.INTRODUCTION',
      icon: <Icon icon={['fas', 'align-left']} />,
      fallback: 'paragraphs',
    },
    {
      key: 'resps',
      value: responsibilities,
      label: 'JOBS.FORM.RESPONSIBILITIES',
      icon: <Icon icon={['fas', 'arrow-right']} />,
      fallback: 'list',
    },
    {
      key: 'reqs',
      value: requirements,
      label: 'JOBS.FORM.REQUIREMENTS',
      icon: <Icon icon={['far', 'star']} />,
      fallback: 'list',
    },
    {
      key: 'benefits',
      value: benefits,
      label: 'JOBS.FORM.BENEFITS',
      icon: <Icon icon={['fas', 'heart']} />,
      fallback: 'list',
    },
    {
      key: 'conclusion',
      value: conclusion,
      label: 'JOBS.FORM.CONCLUSION',
      icon: <Icon icon={['fas', 'circle-check']} />,
      fallback: 'paragraphs',
    },
  ];

  const sections: { key: string; node: React.ReactNode }[] = [];
  specs.forEach((spec) => {
    let body: React.ReactNode = null;

    if (looksLikeHtml(spec.value)) {
      body = (
        <div
          className="description-html job-description-html"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(spec.value as string) }}
        />
      );
    } else if (spec.fallback === 'paragraphs') {
      const paragraphs = jobParagraphs(spec.value ?? null);
      if (paragraphs.length) {
        body = paragraphs.map((p, i) => (
          <p key={`${i}-${p.slice(0, 24)}`} className={`paragraph${!i ? ' first' : ''}`}>
            {p}
          </p>
        ));
      }
    } else {
      const items = jobLines(spec.value ?? null);
      if (items.length) body = <DotList items={items} />;
    }

    if (!body) return;

    sections.push({
      key: spec.key,
      node: (
        <div>
          <SecLabel icon={spec.icon}>{t(spec.label)}</SecLabel>
          {body}
        </div>
      ),
    });
  });

  return (
    <div className={className}>
      {sections.map((section, i) => (
        <React.Fragment key={section.key}>
          {i > 0 && <JobDivider />}
          {section.node}
        </React.Fragment>
      ))}
    </div>
  );
};

const JobContentSectionsStyled = styled(JobContentSections)`
  .icon-chip-root {
    width: 28px;
    height: 28px;
    border-radius: 8px;
    background: ${colors.greenExtraLight};
    color: ${colors.green};
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    flex-shrink: 0;
  }

  .sec-label-root {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 12px;
    font-weight: 800;
    color: ${colors.grey};
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 12px;
  }

  .divider {
    height: 1px;
    background: ${colors.greyLight};
    margin: 26px 0;
  }

  .list {
    list-style: none;
    margin: 0;
    padding: 0 0 0 10px;
  }

  .list-item {
    display: flex;
    gap: 11px;
    align-items: flex-start;
    padding: 7px 0;
  }

  .bullet {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: ${colors.grey};
    flex-shrink: 0;
    margin-top: 9px;
  }

  .item-text {
    color: ${colors.blue};
    font-size: 16px;
    line-height: 1.5;
  }

  .description-html {
    color: ${colors.blue};
    font-size: 16px;
    line-height: 1.5;
    font-weight: 500;

    /* Sections are authored in the editor, so lists and emphasis arrive as
       markup and need their own rules: the app reset strips list markers. */
    p {
      margin: 0 0 12px;

      &:last-child {
        margin-bottom: 0;
      }
    }

    /* The editor stores a blank line as an empty paragraph; rendered as-is it
       stacks on the paragraph margins and doubles the visual gap. */
    p:empty,
    p:has(> br:only-child) {
      display: none;
    }

    ul,
    ol {
      margin: 0 0 12px;
      padding-left: 22px;

      &:last-child {
        margin-bottom: 0;
      }
    }

    ul {
      list-style: disc;
    }

    ol {
      list-style: decimal;
    }

    li {
      margin: 4px 0;
    }

    strong {
      font-weight: 700;
    }

    em {
      font-style: italic;
    }
  }

  .paragraph {
    color: ${colors.blue};
    font-size: 16px;
    line-height: 1.5;
    margin: 12px 0 0;
    font-weight: 500;

    &.first {
      margin: 0;
    }
  }
`;

export default JobContentSectionsStyled;
