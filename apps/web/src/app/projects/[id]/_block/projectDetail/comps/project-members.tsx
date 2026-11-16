import { useProjectWrite } from "@/features/project/use-project-write";
import { http } from "@/lib/http";
import { projectPath } from "@/app/projects/_data/project-api";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { FiPlus, FiUser } from "react-icons/fi";
import { Button } from "@/components/common/button";
import { SelectInput } from "@/components/common/input";
import {
  dangerOutlineClass,
  Field,
  FormDialog,
  linkClass,
  Notice,
  outlineClass,
} from "@/components/common/form-layout";
import { ProjectRemovalDialog } from "@/app/projects/[id]/_block/projectDetail/comps/project-removal-dialog";
import { Card } from "@/app/projects/[id]/_block/projectDetail/comps/card";
import type { Person } from "@/features/project";
import type {
  Member,
  MemberType,
  ProjectDetailData,
} from "@/app/projects/[id]/_block/projectDetail/types";

const memberTypes: readonly MemberType[] = ["dispatcher", "handler", "backup"];

export function ProjectMembers({
  project,
  people,
  onSaved,
}: {
  project?: ProjectDetailData;
  people: readonly Person[];
  onSaved: () => void;
}) {
  const write = useProjectWrite();
  const t = useTranslations("projects");
  const [userId, setUserId] = useState("");
  const [type, setType] = useState<MemberType>("handler");
  const [remove, setRemove] = useState<Member | null>(null);
  const [editing, setEditing] = useState<{
    member: Member;
    type: MemberType;
  } | null>(null);
  const candidates = people.filter(
    (person) =>
      person.status === "active" &&
      (person.eligibleOption || person.companyId !== null) &&
      (person.role === "handler" || person.role === "admin") &&
      !project?.members.some((member) => member.userId === person.id),
  );
  const path = project ? projectPath(project.id) + "/members" : "";
  const stopped = project?.status === "disabled";
  const blocked = !project || stopped || !candidates.length;
  function selectType(value: string, update: (value: MemberType) => void) {
    if (value === "dispatcher" || value === "handler" || value === "backup")
      update(value);
  }
  return (
    <Card title={t("membersTitle")}>
      <p className="m-0 text-sm leading-6 text-text-secondary">
        {t("membersHint")}
      </p>
      {project &&
        !project.members.some((member) => member.type === "dispatcher") && (
          <Notice>{t("noDispatcher")}</Notice>
        )}
      {!project?.members.length && (
        <p className="m-0 rounded-lg bg-subtle px-4 py-5 text-center text-sm text-text-secondary">
          {t("noMembers")}
        </p>
      )}
      {memberTypes.map((group) => {
        const members =
          project?.members.filter((member) => member.type === group) ?? [];
        return (
          members.length > 0 && (
            <div key={group} className="flex flex-col gap-2">
              <h3 className="m-0 text-sm font-semibold text-text-secondary">
                {t(`memberTypes.${group}`)} · {members.length}
              </h3>
              {members.map((member) => (
                <div
                  key={member.userId}
                  className="flex flex-wrap items-center gap-3 rounded-lg border border-divider p-3"
                >
                  <span
                    aria-hidden="true"
                    className="flex size-9 items-center justify-center rounded-full bg-primary-100 text-primary"
                  >
                    <FiUser />
                  </span>
                  <span className="mr-auto font-medium">{member.name}</span>
                  <button
                    type="button"
                    className={linkClass}
                    onClick={() => {
                      setEditing({ member, type: member.type });
                    }}
                  >
                    {t("changeType")}
                  </button>
                  <button
                    type="button"
                    className={dangerOutlineClass}
                    onClick={() => setRemove(member)}
                  >
                    {t("remove")}
                  </button>
                </div>
              ))}
            </div>
          )
        );
      })}
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-3 border-t border-divider pt-5 max-md:grid-cols-1">
        <Field label={t("addMember")}>
          <SelectInput
            value={userId}
            disabled={blocked}
            onChange={(event) => setUserId(event.target.value)}
          >
            <option value="" disabled>
              {t(candidates.length ? "selectMember" : "noCandidates")}
            </option>
            {candidates.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label={t("memberType")}>
          <SelectInput
            value={type}
            disabled={blocked}
            onChange={(event) => selectType(event.target.value, setType)}
          >
            {memberTypes.map((value) => (
              <option key={value} value={value}>
                {t(`memberTypes.${value}`)}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Button
          disabled={blocked || !userId || write.pending}
          icon={<FiPlus />}
          onClick={() =>
            void write.run(async () => {
              await http.post(path, { userId, type });
              setUserId("");
              onSaved();
            })
          }
        >
          {t("join")}
        </Button>
      </div>
      <p className="m-0 text-sm text-text-secondary">
        {t(stopped ? "membersStopped" : "candidatesHint")}
      </p>
      {write.error && <p role="alert">{write.error}</p>}
      {project && remove && (
        <ProjectRemovalDialog
          kind="removeMember"
          member={remove}
          onConfirm={async () => {
            if (remove.memberId === undefined) return;
            await http.delete(path + "/" + remove.memberId);
            setRemove(null);
            onSaved();
          }}
          onClose={() => setRemove(null)}
        />
      )}
      {editing && (
        <FormDialog title={t("changeType")} onClose={() => setEditing(null)}>
          <div className="flex flex-col gap-5">
            <p className="m-0 font-medium">{editing.member.name}</p>
            <Field label={t("memberType")}>
              <SelectInput
                value={editing.type}
                onChange={(event) =>
                  selectType(event.target.value, (next) =>
                    setEditing({ ...editing, type: next }),
                  )
                }
              >
                {memberTypes.map((value) => (
                  <option value={value} key={value}>
                    {t(`memberTypes.${value}`)}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <p className="m-0 text-sm text-text-secondary">
              {write.error && <span role="alert">{write.error}</span>}
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                className={outlineClass}
                onClick={() => setEditing(null)}
              >
                {t("cancel")}
              </button>
              <Button
                disabled={write.pending || editing.type === editing.member.type}
                onClick={() =>
                  void write.run(async () => {
                    if (editing.member.memberId === undefined) return;
                    await http.patch(path + "/" + editing.member.memberId, {
                      type: editing.type,
                    });
                    setEditing(null);
                    onSaved();
                  })
                }
              >
                {t("save")}
              </Button>
            </div>
          </div>
        </FormDialog>
      )}
    </Card>
  );
}
