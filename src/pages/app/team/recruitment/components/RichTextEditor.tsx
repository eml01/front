import React, { useMemo, useRef } from 'react';
import ReactQuill, { Quill } from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import styled from 'styled-components';

type Props = {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
};

// Quill ships no undo/redo icons: its history module has no default buttons.
const icons = Quill.import('ui/icons');
icons.undo =
  '<svg viewbox="0 0 18 18"><polygon class="ql-fill" points="6 10 4 12 2 10 6 10"/><path class="ql-stroke" d="M8.09,13.91A4.6,4.6,0,0,0,9,14,5,5,0,1,0,4,9"/></svg>';
icons.redo =
  '<svg viewbox="0 0 18 18"><polygon class="ql-fill" points="12 10 14 12 16 10 12 10"/><path class="ql-stroke" d="M9.91,13.91A4.6,4.6,0,0,1,9,14a5,5,0,1,1,5-5"/></svg>';

// Deliberately minimal: bold, italic, the two list styles and undo/redo.
// Job descriptions are rendered on the careers page and pushed to job boards,
// so headings, links and free styling stay out of the author's hands.
const FORMATS = ['bold', 'italic', 'list'];

// Quill represents an untouched editor as a single empty paragraph. Callers
// treat '' as "no content", so normalise it or an empty section would be
// stored as markup and rendered as a blank block on the careers page.
const isBlank = (html: string): boolean => html.replace(/<(p|br|\/p)\s*\/?>/g, '').trim() === '';

const RichTextEditor: React.FC<Props> = ({ value, onChange, placeholder, minHeight = 110 }) => {
  const quillRef = useRef<ReactQuill>(null);

  const modules = useMemo(
    () => ({
      toolbar: {
        container: [['bold', 'italic'], [{ list: 'bullet' }, { list: 'ordered' }], ['undo', 'redo']],
        handlers: {
          undo: () => quillRef.current?.getEditor().history.undo(),
          redo: () => quillRef.current?.getEditor().history.redo(),
        },
      },
      // userOnly keeps programmatic content loads out of the undo stack, so the
      // first ctrl-z does not wipe the job you just opened.
      history: { delay: 400, maxStack: 100, userOnly: true },
      clipboard: { matchVisual: false },
    }),
    []
  );

  return (
    <EditorFrame $minHeight={minHeight}>
      <ReactQuill
        ref={quillRef}
        theme="snow"
        value={value}
        onChange={(html) => onChange(isBlank(html) ? '' : html)}
        modules={modules}
        formats={FORMATS}
        placeholder={placeholder}
      />
    </EditorFrame>
  );
};

// Measurements below come from the Recrutement design (grey-150 frame, grey-50
// toolbar band, white writing area).
const EditorFrame = styled.div<{ $minHeight: number }>`
  border: 1px solid #eaecf0;
  border-radius: 10px;
  background: #ffffff;
  overflow: hidden;

  .ql-toolbar.ql-snow {
    border: none;
    border-bottom: 1px solid #eaecf0;
    background: #f9fafb;
    padding: 9px 12px;
    display: flex;
    gap: 14px;
  }

  .ql-toolbar.ql-snow .ql-formats {
    display: flex;
    gap: 14px;
    margin: 0;
  }

  .ql-toolbar.ql-snow button {
    width: 18px;
    height: 18px;
    padding: 0;
  }

  .ql-container.ql-snow {
    border: none;
    background: #ffffff;
    font-family: inherit;
    font-size: inherit;
  }

  .ql-editor {
    font-weight: 400;
    line-height: 1.6;
    color: #1f2c3d;
    min-height: ${({ $minHeight }) => $minHeight}px;
    padding: 14px 16px;
  }

  .ql-editor.ql-blank::before {
    font-style: normal;
    font-size: 13px;
    color: #98a2b3;
    left: 16px;
    right: 16px;
  }
`;

export default RichTextEditor;
