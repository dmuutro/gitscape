import { SHAPES, type Shape } from "@/lib/types";

export function encodeInstance(shape: Shape, instance: number): number {
    return (SHAPES.indexOf(shape) << 16) | instance;
}

export function decodeInstance(code: number): {
    shape: Shape;
    instance: number;
} {
    return { shape: SHAPES[code >> 16], instance: code & 0xffff };
}
