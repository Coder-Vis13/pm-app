import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { isRole, ROLE_LABELS, ROLES } from "@/lib/role-labels";
import type { RoleType } from "@/types/database";

const ROLE_ITEMS = ROLES.map((role) => ({ value: role, label: ROLE_LABELS[role] }));

interface RoleSelectProps {
  value: RoleType;
  /** Called only when a different Role is picked. */
  onChange: (role: RoleType) => void;
  disabled?: boolean;
  /** Names the select for screen readers, e.g. "Workspace Role of Ben". */
  ariaLabel: string;
}

/** A compact Admin / Editor / Viewer picker, for Workspace and Project Roles alike. */
export function RoleSelect({ value, onChange, disabled, ariaLabel }: RoleSelectProps) {
  return (
    <Select
      value={value}
      items={ROLE_ITEMS}
      onValueChange={(next) => {
        if (isRole(next) && next !== value) onChange(next);
      }}
      disabled={disabled}
    >
      <SelectTrigger size="sm" className="w-28 border-neutral-200 text-xs" aria-label={ariaLabel}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {ROLES.map((role) => (
          <SelectItem key={role} value={role}>
            {ROLE_LABELS[role]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
