import { create } from "zustand";
import type { Batch } from "../lib/types";

interface AppState {
  currentBatch: Batch | null;
  setCurrentBatch: (b: Batch | null) => void;
  selectedTemplateId: string;
  setSelectedTemplateId: (id: string) => void;
  selectedStudentId: number | null;
  setSelectedStudentId: (id: number | null) => void;
}

export const useAppStore = create<AppState>((set) => ({
  currentBatch: null,
  setCurrentBatch: (b) => set({ currentBatch: b, selectedStudentId: null }),
  selectedTemplateId: "bonafide",
  setSelectedTemplateId: (id) => set({ selectedTemplateId: id }),
  selectedStudentId: null,
  setSelectedStudentId: (id) => set({ selectedStudentId: id }),
}));
