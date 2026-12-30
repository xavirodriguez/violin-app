import type { HTMLAttributes, ReactNode, SVGAttributes } from 'react';
import type { PitchedFrame } from '@/lib/technique-types';
export interface MotionDivProps extends HTMLAttributes<HTMLDivElement> {
    children?: ReactNode;
}
export interface MotionCircleProps extends SVGAttributes<SVGCircleElement> {
    className?: string;
}
export interface AnimatePresenceProps {
    children?: ReactNode;
}
/** Versión mutable de PitchedFrame para construcción en tests. */
export type MutableTechniqueFrame = {
    -readonly [K in keyof PitchedFrame]: PitchedFrame[K];
};
