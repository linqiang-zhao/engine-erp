import { z } from 'zod';
import { idSchema, versionSchema } from '../validation/common';

export const FORM_FIELD_TYPES = ['text', 'textarea', 'number', 'date', 'select'] as const;
export type FormFieldType = (typeof FORM_FIELD_TYPES)[number];

export const FORM_SUBMISSION_STATUSES = ['pending', 'approved', 'rejected', 'cancelled'] as const;
export type FormSubmissionStatus = (typeof FORM_SUBMISSION_STATUSES)[number];

export const formFieldKeySchema = z
  .string()
  .regex(/^[a-zA-Z][a-zA-Z0-9_]*$/, '字段标识只能包含字母、数字和下划线，且以字母开头')
  .min(1)
  .max(40);

export const formFieldSchema = z
  .object({
    key: formFieldKeySchema,
    label: z.string().min(1).max(60),
    type: z.enum(FORM_FIELD_TYPES),
    required: z.boolean().default(false),
    options: z.array(z.string().min(1).max(100)).max(50).optional(),
    placeholder: z.string().max(100).optional()
  })
  .superRefine((field, ctx) => {
    if (field.type === 'select' && (!field.options || field.options.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['options'],
        message: '下拉字段必须提供选项'
      });
    }
  });

export type FormField = z.infer<typeof formFieldSchema>;

export const formDefinitionKeySchema = z
  .string()
  .regex(/^[a-z][a-z0-9_]*$/, '表单标识只能包含小写字母、数字和下划线，且以字母开头')
  .min(2)
  .max(40);

export const createFormDefinitionSchema = z.object({
  key: formDefinitionKeySchema,
  title: z.string().min(2).max(80),
  description: z.string().max(500).optional(),
  fields: z.array(formFieldSchema).min(1).max(30)
});

export type CreateFormDefinitionRequest = z.infer<typeof createFormDefinitionSchema>;

export const updateFormDefinitionSchema = z.object({
  id: idSchema,
  version: versionSchema,
  title: z.string().min(2).max(80).optional(),
  description: z.string().max(500).optional(),
  fields: z.array(formFieldSchema).min(1).max(30).optional(),
  active: z.boolean().optional()
});

export type UpdateFormDefinitionRequest = z.infer<typeof updateFormDefinitionSchema>;

export const submitFormSchema = z.object({
  formKey: formDefinitionKeySchema,
  data: z.record(z.union([z.string(), z.number(), z.boolean(), z.null()]))
});

export type SubmitFormRequest = z.infer<typeof submitFormSchema>;

export const decideFormSubmissionSchema = z.object({
  id: idSchema,
  version: versionSchema,
  decision: z.enum(['approved', 'rejected']),
  comment: z.string().max(1000).optional()
});

export type DecideFormSubmissionRequest = z.infer<typeof decideFormSubmissionSchema>;

export const formDefinitionDtoSchema = z.object({
  id: idSchema,
  key: formDefinitionKeySchema,
  title: z.string(),
  description: z.string().optional().nullable(),
  fields: z.array(formFieldSchema),
  active: z.boolean(),
  version: versionSchema,
  createdBy: idSchema,
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date()
});

export type FormDefinitionDto = z.infer<typeof formDefinitionDtoSchema>;

export const formSubmissionDtoSchema = z.object({
  id: idSchema,
  formId: idSchema,
  formKey: formDefinitionKeySchema,
  formTitle: z.string(),
  data: z.record(z.union([z.string(), z.number(), z.boolean(), z.null()])),
  status: z.enum(FORM_SUBMISSION_STATUSES),
  submitterId: idSchema,
  submitterName: z.string().optional(),
  decidedBy: idSchema.optional().nullable(),
  decidedByName: z.string().optional().nullable(),
  decidedAt: z.coerce.date().optional().nullable(),
  decisionComment: z.string().optional().nullable(),
  version: versionSchema,
  createdAt: z.coerce.date()
});

export type FormSubmissionDto = z.infer<typeof formSubmissionDtoSchema>;
