import React from 'react';
import styled from 'styled-components';

const StyledWrapper = styled.div`
  .input {
    border: none;
    outline: none;
    border-radius: 15px;
    padding: 1em;
    background-color: #ccc;
    box-shadow: inset 2px 5px 10px rgba(0,0,0,0.3);
    transition: background-color 300ms ease-in-out;
    width: 100%;
    font-family: inherit;
    font-size: 14px;
    color: #333;
  }

  .input:focus {
    background-color: white;
  }

  .input::placeholder {
    color: #666;
  }
`;

interface StyledInputProps {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  placeholder?: string;
  type?: 'text' | 'textarea';
  rows?: number;
  className?: string;
}

export function StyledInput({ 
  value, 
  onChange, 
  placeholder = "Username", 
  type = 'text',
  rows = 3,
  className = ""
}: StyledInputProps) {
  return (
    <StyledWrapper className={className}>
      {type === 'textarea' ? (
        <textarea
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          rows={rows}
          className="input"
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="input"
        />
      )}
    </StyledWrapper>
  );
}
