import React from 'react';
import type {
  BlockWrapperStyle,
  ResponsiveBreakpoint,
  VisualInteractionState,
} from '../store/types';
import { resolveSectionPropertyCascade } from '../utils/sectionStyling';

interface CascadePropertyLabelProps {
  label: string;
  property: string;
  wrapperStyle?: BlockWrapperStyle;
  activeBreakpoint?: ResponsiveBreakpoint;
  activeState?: VisualInteractionState;
}

export const CascadePropertyLabel = ({
  label,
  property,
  wrapperStyle,
  activeBreakpoint = 'desktop',
  activeState = 'default',
}: CascadePropertyLabelProps) => {
  const cascade = resolveSectionPropertyCascade(
    wrapperStyle,
    property,
    activeBreakpoint,
    activeState
  );

  const dotColor = !cascade.valuePresent
    ? 'transparent'
    : cascade.origin === 'hover' ||
      cascade.origin === 'active' ||
      cascade.origin === 'focus'
    ? '#8dd92f'
    : cascade.isInherited
    ? '#60A5FA'
    : '#16A34A';

  return (
    <span
      className="inline-flex items-center gap-1 text-[11px] font-medium truncate"
      style={{ color: 'var(--studio-text-secondary)' }}
      title={`${label}: ${cascade.label}`}
    >
      {cascade.valuePresent && (
        <span
          className="w-1.5 h-1.5 rounded-full shrink-0"
          style={{ backgroundColor: dotColor }}
        />
      )}
      <span className="truncate">{label}</span>
    </span>
  );
};
