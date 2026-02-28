import { z } from 'zod';

// ── POST /requests — Create a new assistance request ─────────────────

export const createRequestSchema = z.object({
    description: z
        .string()
        .min(5, 'Description must be at least 5 characters')
        .max(1000, 'Description must be at most 1000 characters'),
    imageUrl: z
        .string()
        .url('imageUrl must be a valid URL')
        .optional(),
    location: z.object({
        lat: z.number().min(-90).max(90),
        lng: z.number().min(-180).max(180),
    }),
});

export type CreateRequestInput = z.infer<typeof createRequestSchema>;

// ── PATCH /requests/:id — Update a request ───────────────────────────

export const updateRequestSchema = z.object({
    description: z
        .string()
        .min(5)
        .max(1000)
        .optional(),
    status: z
        .enum(['open', 'matched', 'closed'])
        .optional(),
    assignedVolunteer: z
        .string()
        .nullable()
        .optional(),
});

export type UpdateRequestInput = z.infer<typeof updateRequestSchema>;

// ── POST /requests/:id/messages — Send a message ─────────────────────

export const sendMessageSchema = z.object({
    text: z
        .string()
        .min(1, 'Message text cannot be empty')
        .max(2000, 'Message text must be at most 2000 characters'),
    type: z
        .enum(['text', 'image', 'location', 'system'])
        .optional()
        .default('text'),
});

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
