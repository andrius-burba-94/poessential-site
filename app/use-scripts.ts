import { useSyncExternalStore } from "react";

const never = () => () => {};

/** Whether the page's scripts run. False in the built page, so a control that needs them can wait. */
export const useScripts = () => useSyncExternalStore(never, () => true, () => false);
