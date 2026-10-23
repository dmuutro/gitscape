export const formatNumber = new Intl.NumberFormat("en").format;

export const formatDate = new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
}).format;

export { cn } from "cn";
