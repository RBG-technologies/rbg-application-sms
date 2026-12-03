import React from 'react';
import { Chip, ChipProps } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import { EligibilityStatus } from '../../types/eligibility';

interface EligibilityStatusChipProps {
  status: EligibilityStatus | boolean | string;
  size?: ChipProps['size'];
  variant?: ChipProps['variant'];
  showIcon?: boolean;
}

export const EligibilityStatusChip: React.FC<EligibilityStatusChipProps> = ({
  status,
  size = 'small',
  variant = 'filled',
  showIcon = true,
}) => {
  let normalizedStatus: EligibilityStatus = 'NOT_EVALUATED';

  if (typeof status === 'boolean') {
    normalizedStatus = status ? 'ELIGIBLE' : 'NOT_ELIGIBLE';
  } else if (status === 'ELIGIBLE' || status === 'NOT_ELIGIBLE' || status === 'NOT_EVALUATED') {
    normalizedStatus = status;
  }

  if (normalizedStatus === 'ELIGIBLE') {
    return (
      <Chip
        icon={showIcon ? <CheckCircleIcon /> : undefined}
        label="ELIGIBLE"
        color="success"
        size={size}
        variant={variant}
        sx={{
          fontWeight: 700,
          letterSpacing: '0.02em',
        }}
      />
    );
  }

  if (normalizedStatus === 'NOT_ELIGIBLE') {
    return (
      <Chip
        icon={showIcon ? <CancelIcon /> : undefined}
        label="NOT ELIGIBLE"
        color="error"
        size={size}
        variant={variant}
        sx={{
          fontWeight: 700,
          letterSpacing: '0.02em',
        }}
      />
    );
  }

  return (
    <Chip
      icon={showIcon ? <HelpOutlineIcon /> : undefined}
      label="NOT EVALUATED"
      color="default"
      size={size}
      variant={variant}
      sx={{
        fontWeight: 600,
        letterSpacing: '0.02em',
      }}
    />
  );
};

export default EligibilityStatusChip;
