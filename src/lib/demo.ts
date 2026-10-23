import torvalds from "../../tests/fixtures/torvalds.json";
import { cityDataSchema } from "./types";

export const demoCity = cityDataSchema.parse(torvalds);
