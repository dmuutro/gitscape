export const TOOLTIP_OFFSET = 12;

// Elements whose keys are their own: typing fields, then buttons and links.
export const EDITABLE = "input, textarea, select, [contenteditable]";
export const INTERACTIVE = `a, button, ${EDITABLE}`;

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export const SETTINGS_STORAGE_KEY = "gitscape:settings";
