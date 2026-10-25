import { Leva } from "leva";

// Dev builds only. Rendered inline on the left, under the top bar, so it
// never covers the city menu, legend or repo panel.
export default function DevPanel() {
    return (
        <div className="fixed top-18 left-4 w-72">
            <Leva fill collapsed />
        </div>
    );
}
