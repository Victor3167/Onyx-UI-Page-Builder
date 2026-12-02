import React from 'react';
import { motion } from 'framer-motion';
import type { SectionEntranceAnimation } from './store/types';

export interface EntranceMotionSpec {
  initial: Record<string, number>;
  visible: Record<string, number>;
}

export function getAnimationVariants(
  animation?: SectionEntranceAnimation
): EntranceMotionSpec | null {
  switch (animation) {
    case 'fade-in':
      return {
        initial: { opacity: 0 },
        visible: { opacity: 1 },
      };
    case 'slide-up':
      return {
        initial: { opacity: 0, y: 28 },
        visible: { opacity: 1, y: 0 },
      };
    case 'slide-left':
      return {
        initial: { opacity: 0, x: 36 },
        visible: { opacity: 1, x: 0 },
      };
    case 'zoom-in':
      return {
        initial: { opacity: 0, scale: 0.94 },
        visible: { opacity: 1, scale: 1 },
      };
    default:
      return null;
  }
}

export interface AnimatedSectionWrapperProps {
  animation?: SectionEntranceAnimation;
  durationMs?: number;
  delayMs?: number;
  isPreviewMode: boolean;
  replayNonce?: number;
  className?: string;
  children: React.ReactNode;
}

export const AnimatedSectionWrapper = ({
  animation,
  durationMs = 500,
  delayMs = 0,
  isPreviewMode,
  replayNonce = 0,
  className,
  children,
}: AnimatedSectionWrapperProps) => {
  const variants = getAnimationVariants(animation);
  if (!variants) {
    return <div className={className}>{children}</div>;
  }

  const durationSec = Math.max(0.1, Math.min(3, durationMs / 1000));
  const delaySec = Math.max(0, Math.min(3, delayMs / 1000));

  // In Preview mode: real whileInView reveal with overflow-x: clip (keeps sticky header working)
  if (isPreviewMode) {
    return (
      <div className={className} style={{ overflowX: 'clip' }}>
        <motion.div
          initial={variants.initial}
          whileInView={variants.visible}
          viewport={{ once: true, amount: 0.15 }}
          transition={{
            duration: durationSec,
            delay: delaySec,
            ease: 'easeOut',
          }}
        >
          {children}
        </motion.div>
      </div>
    );
  }

  // In Edit mode: remain visible at rest, only animate when user triggers replayNonce > 0
  if (replayNonce > 0) {
    return (
      <div className={className} style={{ overflowX: 'clip' }}>
        <motion.div
          key={`replay-${replayNonce}`}
          initial={variants.initial}
          animate={variants.visible}
          transition={{
            duration: durationSec,
            delay: delaySec,
            ease: 'easeOut',
          }}
        >
          {children}
        </motion.div>
      </div>
    );
  }

  return <div className={className}>{children}</div>;
};
