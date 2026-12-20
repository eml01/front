import React, { FC, useEffect, useState } from 'react';
import colors from '@/styles/colors';
import styled from 'styled-components';
import Icon from "@/components/icon/Icon";

type StartReviewProps = {
  defaultValue?: number;
  value?: number;
  size?: number;
  allowChange?: boolean;
  onUpdateScore?: (score: number) => void;
  className?: string;
};

const StartReview: FC<StartReviewProps> = ({
  value,
  defaultValue = 0,
  size = 15,
  onUpdateScore = () => {},
  allowChange = true,
  className,
}) => {
  const [score, setScore] = useState(defaultValue);

  useEffect(() => {
    if (value) {
      setScore(value);
    }
  }, [value]);

  const onScoreChange = (index: number) => {
    if ((index === score && index !== 1) || !allowChange) {
      return;
    }

    setScore(index === 1 && score === 1 ? 0 : index);
    onUpdateScore(index === 1 && score === 1 ? 0 : index);
  };

  return (
    <div className={className}>
      {[...Array(6).keys()].slice(1).map((index) => (
        <Icon
          key={index}
          fontSize={size}
          className={'star'}
          color={colors.orange}
          onClick={() => onScoreChange(index)}
          icon={[score >= index ? 'fas' : 'far', 'star']}
          cursor={allowChange ? 'pointer' : 'inherit'}
        />
      ))}
    </div>
  );
};

const StartReviewStyled = styled(StartReview)`
  display: flex;
  gap: 4px;
  
  &:hover {
    .star {
      color: ${colors.orangeBright};
    }
  }
`;

export default StartReviewStyled;
