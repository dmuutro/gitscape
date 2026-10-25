import { create } from "zustand";
import { tuningDefaults } from "@/constants/scene";

export const useTuning = create<typeof tuningDefaults>()(() => tuningDefaults);
