/**
 * 各模組 route 與授權 middleware 的轉出口，供 app.ts 引用。
 * 不在此掛載路徑。
 */
export { default as templateRoutes } from "@/modules/module-template/templat.route.js";
export { default as accessRecordsRoutes } from "@/modules/accessRecords/accessRecords.route.js";
export { default as errorReportsRoutes } from "@/modules/errorReports/errorReports.route.js";
export { default as analyticsRoutes } from "@/modules/dataAnalytics/analytics.route.js";
export { requireAuth } from "@/modules/access-auth/access-auth.controller.js";
export { requireRole } from "@/middlewares/require-role.js";
