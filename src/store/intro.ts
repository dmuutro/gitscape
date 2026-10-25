import { create } from "zustand";

// False while the reveal and intro camera play; 3D input (orbit, hover,
// click) waits for it (SPEC: "interactive" = reveal finished, input enabled).
export const useIntro = create<{ interactive: boolean }>()(() => ({
    interactive: false,
}));
