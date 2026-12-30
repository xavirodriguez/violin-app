import React from 'react';
interface SheetMusicProps {
    containerRef: React.RefObject<HTMLDivElement | null>;
    isReady: boolean;
    error: string | undefined;
}
/**
 * Renders the visual container and loading/error states for sheet music.
 */
export declare function SheetMusic({ containerRef, isReady, error }: SheetMusicProps): import("react/jsx-runtime").JSX.Element;
export {};
