import type { Person } from "@/features/project/types";

export function isManagerCandidate(person: Person) {
  return (
    person.role === "manager" &&
    person.status === "active" &&
    (person.eligibleOption || person.companyId !== null)
  );
}
