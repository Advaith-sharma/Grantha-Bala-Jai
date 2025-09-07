import { z } from "zod";

export function validate(schema, data) {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    const msg = parsed.error.issues.map(i => i.message).join("; ");
    const err = new Error(msg);
    err.status = 400;
    throw err;
  }
  return parsed.data;
}

export const schemas = {
  register: z.object({
    name: z.string().min(1),
    username: z.string().min(3),
    password: z.string().min(6),
    is_admin: z.boolean().optional().default(false),
  }),
  login: z.object({
    username: z.string().min(1),
    password: z.string().min(1),
  }),
  addBook: z.object({
    title: z.string().min(1),
    total_copies: z.number().int().positive().default(1),
    authors: z.array(z.string().min(1)).default([]),
  }),
  updateBook: z.object({
    title: z.string().min(1).optional(),
    total_copies: z.number().int().nonnegative().optional(),
    authors: z.array(z.string().min(1)).optional(), // full replacement if provided
  }),
  requestBook: z.object({
    book_id: z.number().int().positive(),
  }),
  cancelRequest: z.object({
    request_id: z.number().int().positive(),
  }),
  issueManual: z.object({
    user_id: z.number().int().positive(),
    book_id: z.number().int().positive(),
    loan_days: z.number().int().positive().optional(),
  }),
  markReturned: z.object({
    issue_id: z.number().int().positive(),
  }),
  informReturn: z.object({
    issue_id: z.number().int().positive(),
  }),
};
