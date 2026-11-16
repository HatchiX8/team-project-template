import { LuChartNoAxesColumn, LuClipboardList, LuFolder, LuSlidersHorizontal } from "react-icons/lu";

// 切版階段的後台導航；登入者角色與權限篩選後續再接入。
export const menuItems = [
  { id: "reports", href: "/reports/list", icon: LuClipboardList, paths: ["/reports"] },
  { id: "maintenance", href: "/maintenance", icon: LuSlidersHorizontal, paths: ["/maintenance"] },
  { id: "projects", href: "/projects", icon: LuFolder, paths: ["/projects"] },
  { id: "analytics", href: "/analytics", icon: LuChartNoAxesColumn, paths: ["/analytics"] },
] as const;
