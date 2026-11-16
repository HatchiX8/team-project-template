import { z } from "zod";

import { exceedsOneYear } from "@/app/analytics/_block/analyticsPanel/date-range";
import { groupings } from "@/app/analytics/_block/analyticsPanel/types";

type ValidationMessages = Record<
  "dateInvalid" | "datePair" | "dateOrder" | "periodTooLong" | "groupInvalid",
  string
>;

export function createQuerySchema(messages: ValidationMessages) {
  const date = z.union([
    z.literal(""),
    z.iso.date({ error: messages.dateInvalid }),
  ]);
  return z
    .object({
      companyId: z.string(),
      projectId: z.string(),
      startDate: date,
      endDate: date,
      groupBy: z.enum(groupings, { error: messages.groupInvalid }),
    })
    .superRefine(({ startDate, endDate }, ctx) => {
      const issue = (path: string, message: string) =>
        ctx.addIssue({ code: "custom", path: [path], message });
      if (Boolean(startDate) !== Boolean(endDate)) {
        issue(startDate ? "endDate" : "startDate", messages.datePair);
      } else if (startDate && endDate) {
        if (startDate > endDate) issue("endDate", messages.dateOrder);
        else if (exceedsOneYear(startDate, endDate))
          issue("endDate", messages.periodTooLong);
      }
    });
}
