import { z } from 'zod';

export const contactTopics = ['order', 'event', 'other'] as const;
export type ContactTopic = (typeof contactTopics)[number];

/** Error messages are translation keys under "contact.form.errors". */
export const contactSchema = z.object({
  topic: z.enum(contactTopics),
  name: z.string().trim().min(2, 'name'),
  phone: z.string().trim().optional(),
  message: z.string().trim().min(10, 'message').max(1000, 'tooLong'),
});

export type ContactValues = { topic: ContactTopic; name: string; phone: string; message: string };
export type ContactErrorKey = 'name' | 'message' | 'tooLong';
