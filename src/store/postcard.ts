import { create } from "zustand";
import type { PostcardFormat } from "@/lib/postcard";

export type PostcardExporter = (format: PostcardFormat) => Promise<void>;

type PostcardState = {
    exporter: PostcardExporter | null;
    exporting: PostcardFormat | null;
};

export const usePostcard = create<PostcardState>(() => ({
    exporter: null,
    exporting: null,
}));

export async function exportPostcard(format: PostcardFormat): Promise<void> {
    const { exporter, exporting } = usePostcard.getState();
    if (exporting) return;
    if (!exporter) {
        throw new Error("City scene is not ready for postcard export.");
    }
    usePostcard.setState({ exporting: format });
    try {
        await exporter(format);
    } finally {
        usePostcard.setState({ exporting: null });
    }
}
