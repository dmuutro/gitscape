// User Timing entries are local browser diagnostics, not analytics. Only a
// matching city's completed intro can finish a submitted search's measurement.
let pendingLogin: string | null = null;

export function startInteractiveMeasurement(login: string) {
    pendingLogin = login.toLowerCase();
    performance.clearMarks("gitscape:search");
    performance.clearMarks("gitscape:interactive");
    performance.clearMeasures("gitscape:time-to-interactive");
    performance.mark("gitscape:search");
}

export function finishInteractiveMeasurement(login: string) {
    if (pendingLogin !== login.toLowerCase()) return;
    pendingLogin = null;
    performance.mark("gitscape:interactive");
    performance.measure(
        "gitscape:time-to-interactive",
        "gitscape:search",
        "gitscape:interactive",
    );
}
