// Input attributes for form fields, matching the server-side zod limits in
// server/src/actions.ts. (The Muse Space version generated these with a
// macro from the action schemas; here they are written out plainly.)

type FieldAttrs = {
  name: string;
  type?: string;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  inputMode?: "numeric" | "email" | "text";
  required?: boolean;
};

const email = (name: string): FieldAttrs => ({ name, type: "email", maxLength: 120, inputMode: "email", required: true });
const password = (name: string, minLength?: number): FieldAttrs => ({ name, type: "password", minLength, maxLength: 128, required: true });

export const FIELDS = {
  register: {
    name: { name: "name", type: "text", minLength: 2, maxLength: 60, required: true } satisfies FieldAttrs,
    email: email("email"),
    password: password("password", 8),
  },
  login: {
    email: email("email"),
    password: password("password"),
  },
  resetPasswordWithRecoveryCode: {
    email: email("email"),
    recoveryCode: { name: "recoveryCode", type: "text", minLength: 8, maxLength: 40, required: true } satisfies FieldAttrs,
    newPassword: password("newPassword", 8),
  },
  requestEmailResetCode: {
    email: email("email"),
  },
  resetPasswordWithEmailCode: {
    email: email("email"),
    code: { name: "code", type: "text", minLength: 6, maxLength: 6, inputMode: "numeric", required: true } satisfies FieldAttrs,
    newPassword: password("newPassword", 8),
  },
  changePassword: {
    currentPassword: password("currentPassword"),
    newPassword: password("newPassword", 8),
  },
  regenerateRecoveryCode: {
    currentPassword: password("currentPassword"),
  },
  deleteAccount: {
    password: password("password"),
  },
  logSession: {
    minutes: { name: "minutes", type: "number", min: 1, max: 720, inputMode: "numeric", required: true } satisfies FieldAttrs,
    topic: { name: "topic", type: "text", maxLength: 120 } satisfies FieldAttrs,
  },
  updateSettings: {
    dailyTargetMinutes: { name: "dailyTargetMinutes", type: "number", min: 30, max: 600, inputMode: "numeric", required: true } satisfies FieldAttrs,
  },
  addNote: {
    text: { name: "text", maxLength: 1000, required: true } satisfies FieldAttrs,
  },
} as const;
