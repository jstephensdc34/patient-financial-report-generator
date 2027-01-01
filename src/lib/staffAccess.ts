export function hasStaffApproval(roles: readonly string[]): boolean {
  return roles.includes('staff') || roles.includes('admin');
}
