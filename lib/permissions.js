// Every admin area has one permission key. The owner (ADMIN_EMAIL login) has
// everything ("*"); staff get only the keys the owner ticks.
export const PERMISSIONS = [
  { key: "dashboard", label: "Dashboard" },
  { key: "products", label: "Products & Bulk upload" },
  { key: "inventory", label: "Inventory / Low stock" },
  { key: "orders", label: "Orders & Abandoned checkouts" },
  { key: "quotes", label: "Quote requests" },
  { key: "customers", label: "Customers & Buyer approval" },
  { key: "marketing", label: "Coupons & Live broadcast" },
  { key: "reviews", label: "Reviews, Feedback & Product requests" },
  { key: "reports", label: "Sales reports" },
  { key: "content", label: "Appearance & Content" },
  { key: "settings", label: "Settings, Features, Languages" },
  { key: "data", label: "Import/Export, Backup & Storage" },
  { key: "activity", label: "Activity log" },
];

export const ALL_KEYS = PERMISSIONS.map((p) => p.key);

export function can(admin, perm) {
  if (!admin) return false;
  if (!perm) return true; // route open to any logged-in admin/staff
  const perms = admin.perms || [];
  if (admin.owner === true || perms.includes("*")) return true;
  return Array.isArray(perm) ? perm.some((k) => perms.includes(k)) : perms.includes(perm);
}
