export interface AdminActionState {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string>;
  /** Raw submitted values, echoed back so uncontrolled forms keep user input. */
  values?: Record<string, string>;
  /** Set when a newly created product is saved so the form keeps editing it. */
  createdId?: string;
}

export const EMPTY_ADMIN_ACTION_STATE: AdminActionState = { ok: false, message: "" };
