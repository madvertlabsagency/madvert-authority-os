/** Roles, highest first. Permission checks compare rank: a role may do anything a lower role may do. */
export const ROLES = [
  { id: "super_admin", name: "Super Admin", rank: 100, description: "Every workspace, every setting." },
  { id: "owner", name: "Workspace Owner", rank: 80, description: "Full control of this workspace, team and integrations." },
  { id: "manager", name: "Manager", rank: 60, description: "Runs campaigns, approves sends, manages records." },
  { id: "member", name: "Team Member", rank: 40, description: "Works with contacts, reviews and tasks." },
  { id: "analyst", name: "Analyst", rank: 30, description: "Read everything, manage intelligence data and reports." },
  { id: "viewer", name: "Client Viewer", rank: 10, description: "Read-only dashboards and reports." },
] as const;
export type RoleId = (typeof ROLES)[number]["id"];

export const PERMISSIONS: Record<string, { rank: number; description: string }> = {
  "workspace.manage": { rank: 80, description: "Edit workspace, team, integrations and danger zone" },
  "campaigns.approve": { rank: 60, description: "Approve and launch campaigns, send live messages" },
  "records.write": { rank: 40, description: "Create and edit contacts, reviews, listings, tasks" },
  "intel.write": { rank: 30, description: "Add AI measurements, mentions, backlinks, reports" },
  "records.read": { rank: 10, description: "View dashboards, records and reports" },
};

export const rankOf = (role: string) => ROLES.find((r) => r.id === role)?.rank ?? 0;
export const can = (role: string, permission: keyof typeof PERMISSIONS) => rankOf(role) >= (PERMISSIONS[permission]?.rank ?? 999);
