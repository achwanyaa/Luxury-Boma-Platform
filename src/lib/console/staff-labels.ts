// Role names for screens. Kept apart from staff.ts (server-only) so client components can use them.
export const ROLE_LABEL = {
  lb_admin: "Super admin",
  lb_reviewer: "Reviewer",
  lb_editor: "Editor",
  client_staff: "Sales",
} as const;
