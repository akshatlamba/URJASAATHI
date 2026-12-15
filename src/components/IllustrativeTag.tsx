import { USE_MOCKS } from "@/lib/api";

interface IllustrativeTagProps {
  forceShow?: boolean;
  label?: string;
}

export function IllustrativeTag({
  forceShow = false,
  label = "Illustrative data",
}: IllustrativeTagProps) {
  if (!USE_MOCKS && !forceShow) return null;

  return (
    <span className="px-gutter-sm py-0.5 rounded bg-light-surface-container-low border border-light-outline-variant font-mono text-label-sm uppercase text-light-on-surface-variant whitespace-nowrap">
      {label}
    </span>
  );
}
