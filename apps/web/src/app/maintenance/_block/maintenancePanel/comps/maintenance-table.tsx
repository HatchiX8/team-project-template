import styles from "@/app/maintenance/_block/maintenancePanel/comps/maintenance-table.module.css";
import { formatDateTime } from "@/lib/date-time";
import { useTranslations } from "next-intl";
import { Table, type TableColumn } from "@/components/common/table";

import type {
  Company,
  Person,
  MaintenanceTab,
  MaintenanceAction,
  Status,
} from "@/app/maintenance/_block/maintenancePanel/comps/preview-data";

const actionBaseClass =
  "min-h-9 cursor-pointer rounded px-2 py-1 text-sm font-semibold hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed disabled:text-disabled-text";

export const actionClass = `${actionBaseClass} text-primary`;
const dangerActionClass = `${actionBaseClass} text-danger`;

function StatusBadge({ status }: { status: Status }) {
  const t = useTranslations("maintenance");
  const colors = {
    active: "bg-success-bg text-success",
    pending: "bg-warning-bg text-warning",
    disabled: "bg-danger-bg text-danger",
  };
  return (
    <span
      className={`inline-flex items-center h-6 rounded-full px-2.5 text-xs font-medium whitespace-nowrap ${colors[status]}`}
    >
      {t(`status.${status}`)}
    </span>
  );
}

export function MaintenanceTable({
  tab,
  companyRows,
  people,
  showKey,
  onOpen,
  onCopy,
}: {
  tab: MaintenanceTab;
  companyRows: readonly Company[];
  people: readonly Person[];
  showKey: boolean;
  onOpen: (dialog: MaintenanceAction) => void;
  onCopy: (key: string) => void;
}) {
  const t = useTranslations("maintenance");
  const companyColumns: [TableColumn<Company>, ...TableColumn<Company>[]] = [
    {
      key: "companyName",
      header: t("columns.companyName"),
      render: (item) => (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">{item.name}</span>
            {item.internal && (
              <span className="rounded-full bg-info-bg px-2 py-0.5 text-xs font-semibold text-info">
                {t("internal")}
              </span>
            )}
          </div>
        </>
      ),
    },
    {
      key: "displayName",
      header: t("columns.displayName"),
      className: "min-w-40 max-w-60 wrap-break-word",
      render: (item) => item.displayName,
    },
    {
      key: "ident",
      header: t("columns.ident"),
      render: (item) => (
        <>
          <code className="rounded bg-subtle px-2 py-0.5">{item.ident}</code>
        </>
      ),
    },
    {
      key: "key",
      header: t("columns.key"),
      render: (item) => (
        <>
          <div className="flex items-center gap-1 whitespace-nowrap">
            <code className="rounded bg-subtle px-2 py-0.5">
              {item.key ?? "—"}
            </code>
            <button
              type="button"
              className={actionClass}
              aria-label={t("copyKey", { name: item.name })}
              disabled={item.key === null}
              onClick={() => item.key && onCopy(item.key)}
            >
              {t("copy")}
            </button>
          </div>
        </>
      ),
    },
    {
      key: "status",
      header: t("columns.status"),
      render: (item) => (
        <>
          <StatusBadge status={item.status} />
        </>
      ),
    },
    {
      key: "projects",
      header: t("columns.projects"),
      render: (item) => <>{t("projectCount", { count: item.projects })}</>,
    },
    {
      key: "actions",
      header: t("columns.actions"),
      render: (item) => (
        <>
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              className={actionClass}
              onClick={() => onOpen({ kind: "edit", tab, item })}
            >
              {t("edit")}
            </button>
            {!item.internal && (
              <button
                type="button"
                className={
                  item.status === "active" ? dangerActionClass : actionClass
                }
                onClick={() =>
                  onOpen({
                    kind: item.status === "active" ? "disable" : "activate",
                    tab,
                    item,
                  })
                }
              >
                {t(
                  item.status === "active"
                    ? "disable"
                    : item.status === "pending"
                      ? "activate"
                      : "reactivate",
                )}
              </button>
            )}
            {!item.internal && item.status === "pending" && (
              <button
                type="button"
                className={dangerActionClass}
                onClick={() => onOpen({ kind: "disable", tab, item })}
              >
                {t("disable")}
              </button>
            )}
          </div>
        </>
      ),
    },
  ];
  const personColumns: [TableColumn<Person>, ...TableColumn<Person>[]] = [
    {
      key: "name",
      header: t("columns.name"),
      render: (item) => (
        <>
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-100 font-bold text-primary"
            >
              {item.name[0]}
            </span>
            <span className="font-semibold">{item.name}</span>
            {!item.companyId && (
              <span className="text-xs text-text-secondary">
                {t("unbound")}
              </span>
            )}
            {item.self && (
              <span className="text-xs text-text-secondary">{t("self")}</span>
            )}
          </div>
        </>
      ),
    },
    {
      key: "companyOrRole",
      header: t(tab === "customer" ? "columns.company" : "columns.role"),
      render: (item) => (
        <>
          {tab === "customer" ? (
            (item.companyName ?? t("unbound"))
          ) : (
            <span className="rounded-full bg-info-bg px-2.5 py-1 text-xs font-semibold text-info">
              {t(`roles.${item.role}`)}
            </span>
          )}
        </>
      ),
    },
    {
      key: "date",
      header: t("columns.lastLogin"),
      render: (item) => <>{formatDateTime(item.lastLogin)}</>,
    },
    {
      key: "status",
      header: t("columns.status"),
      render: (item) => (
        <>
          <StatusBadge status={item.status} />
        </>
      ),
    },
    {
      key: "actions",
      header: t("columns.actions"),
      render: (item) => (
        <>
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              className={actionClass}
              onClick={() => onOpen({ kind: "edit", tab, item })}
            >
              {t("edit")}
            </button>
            {tab === "staff" && (
              <button
                type="button"
                className={dangerActionClass}
                onClick={() =>
                  onOpen({
                    kind: item.status === "active" ? "disable" : "activate",
                    tab,
                    item,
                  })
                }
              >
                {t(item.status === "active" ? "disable" : "activate")}
              </button>
            )}
            <button
              type="button"
              disabled={!item.companyId}
              className={dangerActionClass}
              onClick={() => onOpen({ kind: "unbind", tab, item })}
            >
              {t("unbind")}
            </button>
          </div>
        </>
      ),
    },
  ];
  return (
    <div className={styles.tableRegion}>
      {tab === "company" ? (
        <Table
          columns={[
            companyColumns[0],
            ...companyColumns
              .slice(1)
              .filter((column) => showKey || column.key !== "key"),
          ]}
          data={companyRows}
          getRowKey={(row) => row.id}
          caption={t("tabs.company")}
          emptyMessage={t("empty")}
          tableClassName="min-w-290"
        />
      ) : (
        <Table
          columns={[
            personColumns[0],
            ...personColumns
              .slice(1)
              .filter((column) => tab === "staff" || column.key !== "date"),
          ]}
          data={people}
          getRowKey={(row) => row.id}
          caption={t(`tabs.${tab}`)}
          emptyMessage={t("empty")}
          tableClassName={tab === "customer" ? "min-w-190" : "min-w-205"}
        />
      )}
    </div>
  );
}
