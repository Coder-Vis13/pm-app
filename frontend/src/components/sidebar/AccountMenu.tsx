import { useCallback, useState } from "react";
import { ChevronsUpDown } from "lucide-react";
import { useSession } from "@/auth/useSession";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { accountDetails } from "@/lib/account";
import { signOut } from "@/lib/supabase";
import { getInitials } from "@/lib/task-format";
import { SidebarDropdownMenu, SidebarMenuItem } from "./SidebarDropdownMenu";

/**
 * Sidebar footer for a registered user: who is signed in, and Sign out. Signing
 * out leaves `/app` through `RequireSession`, and the `AuthProvider` clears the
 * cached data.
 */
export function AccountMenu({ inert }: { inert: boolean }) {
  const account = accountDetails(useSession().session);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  if (!account) return null;

  const { userId, name, email } = account;

  return (
    <div inert={inert} className="shrink-0 border-t border-neutral-200 p-2">
      <SidebarDropdownMenu
        open={open}
        onClose={close}
        side="top"
        align="start"
        trigger={
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={open}
            onClick={() => setOpen((prev) => !prev)}
            className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-neutral-100"
          >
            <Avatar size="sm" aria-hidden>
              <AvatarFallback userId={userId}>{getInitials(name)}</AvatarFallback>
            </Avatar>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-neutral-900" title={name}>
                {name}
              </span>
              <span className="block truncate text-xs text-neutral-500" title={email}>
                {email}
              </span>
            </span>
            <ChevronsUpDown
              aria-hidden
              className="size-4 shrink-0 text-neutral-400"
              strokeWidth={1.75}
            />
          </button>
        }
      >
        <SidebarMenuItem label="Sign out" onClick={() => void signOut()} />
      </SidebarDropdownMenu>
    </div>
  );
}
