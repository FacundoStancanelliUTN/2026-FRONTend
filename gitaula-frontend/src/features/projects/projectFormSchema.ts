import { z } from 'zod';
export const projectFormSchema = z
  .object({
    projectName: z
      .string()
      .trim()
      .min(1, 'Ingresá un título.')
      .max(255, 'El título admite hasta 255 caracteres.'),
    description: z.string().trim().min(3, 'Ingresá una descripción.'),
    templateOwner: z.string().trim().min(1, 'Indicá el owner del template.'),
    templateRepo: z.string().trim().min(1, 'Indicá el repositorio template.'),
    targetOrg: z.string().trim().min(1, 'Indicá la organización destino.'),
    teamFormationMode: z.enum(['MANUAL_TEACHER', 'SELF_ORGANIZED_STUDENTS']),
    teamFormationDeadline: z.union([z.iso.date(), z.literal('')]),
    type: z.enum(['GROUP', 'INDIVIDUAL']),
  })
  .superRefine((data, ctx) => {
    if (data.teamFormationMode === 'SELF_ORGANIZED_STUDENTS' && !data.teamFormationDeadline)
      ctx.addIssue({
        code: 'custom',
        path: ['teamFormationDeadline'],
        message: 'Es obligatoria en modo autoorganizado.',
      });
  });
export type ProjectFormValues = z.infer<typeof projectFormSchema>;
