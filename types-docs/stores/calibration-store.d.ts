interface CalibrationState {
    noiseFloor: number;
    lastCalibratedAt: number | undefined;
    isCalibrated: boolean;
    setCalibration: (noiseFloor: number) => void;
    calibrate: () => Promise<void>;
    reset: () => void;
}
export declare const useCalibrationStore: import("zustand").UseBoundStore<Omit<import("zustand").StoreApi<CalibrationState>, "setState" | "persist"> & {
    setState(partial: CalibrationState | Partial<CalibrationState> | ((state: CalibrationState) => CalibrationState | Partial<CalibrationState>), replace?: false | undefined): unknown;
    setState(state: CalibrationState | ((state: CalibrationState) => CalibrationState), replace: true): unknown;
    persist: {
        setOptions: (options: Partial<import("zustand/middleware").PersistOptions<CalibrationState, unknown, unknown>>) => void;
        clearStorage: () => void;
        rehydrate: () => Promise<void> | void;
        hasHydrated: () => boolean;
        onHydrate: (fn: (state: CalibrationState) => void) => () => void;
        onFinishHydration: (fn: (state: CalibrationState) => void) => () => void;
        getOptions: () => Partial<import("zustand/middleware").PersistOptions<CalibrationState, unknown, unknown>>;
    };
}>;
export {};
