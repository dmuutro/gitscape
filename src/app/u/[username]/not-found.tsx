import { MessageScreen } from "@/components/ui/MessageScreen";

export default function CityNotFound() {
    return (
        <MessageScreen
            title="No city here… yet"
            detail="We couldn't find a GitHub user with that username."
            art={
                <svg
                    aria-hidden="true"
                    viewBox="0 0 120 60"
                    className="w-32 text-text-muted"
                >
                    <rect
                        x="12"
                        y="12"
                        width="96"
                        height="36"
                        rx="6"
                        className="fill-surface stroke-border"
                        strokeDasharray="6 4"
                        strokeWidth="2"
                    />
                </svg>
            }
        />
    );
}
