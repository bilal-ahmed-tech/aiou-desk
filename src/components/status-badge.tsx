import {
  CircleCheck,
  CircleDashed,
  CircleX,
  Clock,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { ADMISSION_STATUSES, labelOf, type AdmissionStatus } from "@/data/labels";

/**
 * The only place that draws an admission status. Colour, icon and word always
 * go together, so the status can still be read without colour.
 */
const STATUS_LOOK: Record<AdmissionStatus, { Icon: LucideIcon; className: string }> = {
  advance: { Icon: Clock, className: "bg-neutral-600 text-neutral-50" },
  in_process: { Icon: CircleDashed, className: "bg-brand-600 text-white" },
  objection: { Icon: TriangleAlert, className: "bg-warning-700 text-white" },
  confirmed: { Icon: CircleCheck, className: "bg-success-700 text-white" },
  cancelled: { Icon: CircleX, className: "bg-danger-700 text-white" },
};

export function StatusBadge({ status }: { status: AdmissionStatus }) {
  const { Icon, className } = STATUS_LOOK[status];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-xs font-medium whitespace-nowrap ${className}`}
    >
      <Icon className="size-3" aria-hidden="true" />
      {labelOf(ADMISSION_STATUSES, status)}
    </span>
  );
}
