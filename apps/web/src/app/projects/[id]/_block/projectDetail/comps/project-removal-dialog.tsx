import { useTranslations } from "next-intl";
import { FormDialog } from "@/components/common/form-layout";
import { Button } from "@/components/common/button";
import { useProjectWrite } from "@/features/project/use-project-write";
import type {
  Equipment,
  Member,
} from "@/app/projects/[id]/_block/projectDetail/types";

type RemovalProps = { onClose: () => void; onConfirm: () => Promise<void> } & (
  | { kind: "deleteEquipment"; equipment: Equipment }
  | { kind: "removeMember"; member: Member }
);

export function ProjectRemovalDialog(props: RemovalProps) {
  const write = useProjectWrite();
  const t = useTranslations("projects");
  const deleting = props.kind === "deleteEquipment";
  const title = deleting
    ? t("confirm.deleteEquipmentTitle", { name: props.equipment.code })
    : t("confirm.removeMemberTitle", { name: props.member.name });
  const description = deleting
    ? t(
        props.equipment.referenced
          ? "equipmentReferenced"
          : "confirm.deleteEquipmentDescription",
      )
    : props.member.unresolvedReportCodes.length
      ? t("memberBusy", {
          reports: props.member.unresolvedReportCodes.join("、"),
        })
      : t("confirm.removeMemberDescription");
  const blocked =
    props.kind === "deleteEquipment"
      ? props.equipment.referenced
      : props.member.unresolvedReportCodes.length > 0;
  return (
    <FormDialog
      title={title}
      onClose={() => {
        if (!write.pending) props.onClose();
      }}
    >
      <p>{description}</p>
      {write.error && <p role="alert">{write.error}</p>}
      <Button
        variant="danger"
        disabled={blocked || write.pending}
        onClick={() => void write.run(props.onConfirm)}
      >
        {t(
          deleting
            ? "confirm.deleteEquipmentAction"
            : "confirm.removeMemberAction",
        )}
      </Button>
    </FormDialog>
  );
}
