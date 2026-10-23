import torvalds from "../../tests/fixtures/torvalds.json";
import { cityDataSchema } from "./schema";

export const demoCity = cityDataSchema.parse(torvalds);
