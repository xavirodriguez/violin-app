import { CurriculumUnit } from '@/lib/domain/curriculum';
interface CurriculumStore {
    units: CurriculumUnit[];
    unlockLesson: (unitId: string, lessonId: string) => void;
    completeLesson: (unitId: string, lessonId: string) => void;
    initializeCurriculum: (units: CurriculumUnit[]) => void;
}
export declare const useCurriculumStore: import("zustand").UseBoundStore<Omit<import("zustand").StoreApi<CurriculumStore>, "setState" | "persist"> & {
    setState(partial: CurriculumStore | Partial<CurriculumStore> | ((state: CurriculumStore) => CurriculumStore | Partial<CurriculumStore>), replace?: false | undefined): unknown;
    setState(state: CurriculumStore | ((state: CurriculumStore) => CurriculumStore), replace: true): unknown;
    persist: {
        setOptions: (options: Partial<import("zustand/middleware").PersistOptions<CurriculumStore, CurriculumStore, unknown>>) => void;
        clearStorage: () => void;
        rehydrate: () => Promise<void> | void;
        hasHydrated: () => boolean;
        onHydrate: (fn: (state: CurriculumStore) => void) => () => void;
        onFinishHydration: (fn: (state: CurriculumStore) => void) => () => void;
        getOptions: () => Partial<import("zustand/middleware").PersistOptions<CurriculumStore, CurriculumStore, unknown>>;
    };
}>;
export {};
