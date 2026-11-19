import { http } from "@/lib/http";
import type { PaginatedData } from "@/types/api";
import type { Person, ListParams, UserUpdate } from "@/app/maintenance/_block/maintenancePanel/api/types";

export function listUsers(params: ListParams, signal: AbortSignal) {
  return http.get<PaginatedData<Person>>("/users", { params, signal });
}
export function updateUser(id: string, input: UserUpdate) {
  return http.patch<null>("/users/" + encodeURIComponent(id), input);
}
