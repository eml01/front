import Colors from '@/styles/colors';
import React, { useState } from 'react';
import styled from 'styled-components';

interface Props {
  className?: string;
  label: string;
  value: string;
  /** Called with the digits alone, cut at `length`: whatever else was typed or pasted is dropped. */
  onChange: (digits: string) => void;
  length?: number;
  invalid?: boolean;
}

/*
 * The emailed code, one box per digit, the focus moving to the next box as each one is typed.
 *
 * The boxes only draw the value: a single real input lies over them, so a paste and the browser's
 * one-time-code autofill land whole, the delete key walks back, and a screen reader reads one
 * field. Its caret is kept at the end, so a click on any box types into the next empty one.
 */
const CodeInput: React.FC<Props> = ({ className, label, value, onChange, length = 6, invalid = false }) => {
  const [focused, setFocused] = useState(false);
  const current = Math.min(value.length, length - 1);

  const keepCaretAtEnd = (input: HTMLInputElement) => {
    const end = input.value.length;
    if (input.selectionStart !== end || input.selectionEnd !== end) {
      input.setSelectionRange(end, end);
    }
  };

  return (
    <div className={className}>
      <div className="code-boxes" aria-hidden>
        {Array.from({ length }, (_, index) => (
          <div
            key={index}
            data-testid="code-box"
            className={[
              'code-box',
              focused && index === current ? 'code-box-active' : '',
              invalid ? 'code-box-invalid' : '',
            ].join(' ')}
          >
            {value[index] ?? ''}
          </div>
        ))}
      </div>
      <input
        aria-label={label}
        value={value}
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, length))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSelect={(event) => keepCaretAtEnd(event.currentTarget)}
      />
    </div>
  );
};

const CodeInputStyled = styled(CodeInput)`
  position: relative;
  width: 100%;

  .code-boxes {
    display: flex;
    gap: 10px;
  }

  .code-box {
    flex: 1;
    height: 54px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid #d9d9d9;
    border-radius: 8px;
    background: white;
    font-size: 22px;
    font-weight: 600;
    color: ${Colors.blue};
    transition: border-color 0.2s, box-shadow 0.2s;
  }

  .code-box-active {
    border-color: ${Colors.green};
    box-shadow: 0 0 0 3px rgba(0, 166, 81, 0.15);
  }

  .code-box-invalid {
    border-color: ${Colors.red};
  }

  /* Laid over the boxes, invisible but taking the clicks, the typing, a paste and the autofill. */
  input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    border: 0;
    outline: none;
    background: transparent;
    color: transparent;
    caret-color: transparent;
    font-size: 16px;
    cursor: text;

    &::selection {
      background: transparent;
    }
  }
`;

export default CodeInputStyled;
