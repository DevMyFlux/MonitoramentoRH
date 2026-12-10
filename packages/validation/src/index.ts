import { z } from "zod";

export const roleSchema = z.enum(["DEV", "ADMIN", "RH", "COMUM"]);

export const apiErrorSchema = z.object({
  code: z.string().min(1),
  message: z.string().min(1),
  details: z.record(z.string(), z.unknown()).optional()
});

export const healthStatusSchema = z.object({
  service: z.literal("my-flux-api"),
  status: z.literal("ok"),
  version: z.string().min(1)
});

export const emailSchema = z.string().email().max(255).toLowerCase();

export const passwordSchema = z.string().min(12).max(256);

/** O que a senha criada pela própria pessoa precisa ter (a tela mostra a mesma lista). */
export const requisitosDaSenha: readonly { texto: string; atende: (senha: string) => boolean }[] = [
  { texto: "Pelo menos 12 caracteres", atende: (s) => s.length >= 12 },
  { texto: "Uma letra maiúscula", atende: (s) => /\p{Lu}/u.test(s) },
  { texto: "Uma letra minúscula", atende: (s) => /\p{Ll}/u.test(s) },
  { texto: "Um número", atende: (s) => /\d/.test(s) }
];

export const novaSenhaSchema = passwordSchema.refine(
  (senha) => requisitosDaSenha.every((r) => r.atende(senha)),
  "A senha precisa de 12 caracteres ou mais, com letra maiúscula, letra minúscula e número."
);

export const trocarSenhaRequestSchema = z.object({
  senhaAtual: z.string().min(1).max(256),
  novaSenha: novaSenhaSchema
});

export const loginRequestSchema = z.object({
  email: emailSchema,
  password: z.string().min(1)
});

export const refreshRequestSchema = z.object({
  refreshToken: z.string().min(1)
});

export const forgotPasswordRequestSchema = z.object({
  email: emailSchema
});

export const resetPasswordRequestSchema = z.object({
  token: z.string().min(1),
  password: passwordSchema
});

export const acceptInvitationRequestSchema = z.object({
  token: z.string().min(1),
  password: passwordSchema
});

export const scopeInputSchema = z.object({
  companyId: z.string().uuid().nullable().optional(),
  operationId: z.string().uuid().nullable().optional(),
  unitId: z.string().uuid().nullable().optional(),
  isGlobal: z.boolean().default(false)
});

// Cargo, nível de governança e área: obrigatórios em toda conta NOVA e ao editar uma conta antiga.
// As mensagens saem prontas para a tela, campo a campo. A lista de níveis é a mesma de
// packages/shared (conta.ts); um teste da API garante a igualdade.
export const nivelGovernancaSchema = z.enum(["assistente", "supervisor", "coordenador", "diretoria"], {
  error: "Escolha o nível de governança."
});

export const cargoSchema = z
  .string({ error: "Informe o cargo." })
  .trim()
  .min(2, "Informe o cargo (pelo menos 2 letras).")
  .max(120, "O cargo pode ter até 120 letras.");

export const areaIdSchema = z.string({ error: "Escolha a área." }).uuid("Escolha a área.");

export const cadastroDaContaSchema = z.object({
  cargo: cargoSchema,
  nivelGovernanca: nivelGovernancaSchema,
  areaId: areaIdSchema
});

export const createUserRequestSchema = z.object({
  email: emailSchema,
  name: z.string().min(2).max(160),
  role: roleSchema,
  /** Sem senha (o normal), o servidor gera a provisória. De todo jeito ela tem de ser trocada. */
  password: passwordSchema.optional(),
  scopes: z.array(scopeInputSchema).default([]),
  ...cadastroDaContaSchema.shape
});

export const invitationRequestSchema = z.object({
  email: emailSchema,
  name: z.string().min(2).max(160),
  role: roleSchema,
  scopes: z.array(scopeInputSchema).default([]),
  ...cadastroDaContaSchema.shape
});

/** Editar o cadastro de uma conta (inclusive antiga): os três campos juntos, completos. */
export const updateUserRegistrationSchema = z.object({
  name: z.string().min(2).max(160).optional(),
  ...cadastroDaContaSchema.shape
});

export const areaCreateSchema = z.object({
  nome: z.string({ error: "Informe o nome da área." }).trim().min(2, "Informe o nome da área.").max(80)
});

export const areaUpdateSchema = z
  .object({
    nome: z.string().trim().min(2).max(80).optional(),
    ativa: z.boolean().optional()
  })
  .refine((v) => v.nome !== undefined || v.ativa !== undefined, "Informe o nome ou a situação.");

export const idParamsSchema = z.object({
  id: z.string().uuid()
});

/**
 * Manual, per-employee, per-day correction applied on top of the automatically
 * generated schedule — used from Fase 6 onward. `code` is only shape-checked
 * here; the API validates it against the shared schedule codes catalog
 * (packages/shared/schedule-codes), since that package cannot currently be
 * imported from packages/validation (see tsconfig rootDir note in shared).
 */
export const scheduleDayOverrideInputSchema = z.object({
  operationId: z.string().uuid(),
  employeeId: z.string().uuid(),
  date: z.string().date(),
  code: z.string().min(1).max(10),
  reason: z.string().max(500).nullable().optional()
});

export const companyInputSchema = z.object({
  name: z.string().min(2).max(180),
  document: z.string().max(40).nullable().optional()
});

export const clientInputSchema = z.object({
  companyId: z.string().uuid(),
  name: z.string().min(2).max(180),
  document: z.string().max(40).nullable().optional()
});

export const unitInputSchema = z.object({
  companyId: z.string().uuid(),
  clientId: z.string().uuid().nullable().optional(),
  name: z.string().min(2).max(180),
  code: z.string().max(40).nullable().optional()
});

export const contractInputSchema = z.object({
  companyId: z.string().uuid(),
  clientId: z.string().uuid(),
  name: z.string().min(2).max(180),
  code: z.string().max(40).nullable().optional(),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional()
});

export const operationInputSchema = z.object({
  companyId: z.string().uuid(),
  clientId: z.string().uuid(),
  contractId: z.string().uuid().nullable().optional(),
  unitId: z.string().uuid(),
  name: z.string().min(2).max(180),
  code: z.string().max(40).nullable().optional()
});

export const serviceInputSchema = z.object({
  operationId: z.string().uuid(),
  name: z.string().min(2).max(180),
  code: z.string().max(40).nullable().optional()
});

export const obligationInputSchema = z.object({
  operationId: z.string().uuid(),
  serviceId: z.string().uuid().nullable().optional(),
  title: z.string().min(2).max(180),
  description: z.string().max(2000).nullable().optional()
});

export const jobFunctionInputSchema = z.object({
  operationId: z.string().uuid().nullable().optional(),
  name: z.string().min(2).max(180),
  code: z.string().max(40).nullable().optional(),
  description: z.string().max(2000).nullable().optional()
});

export const importTypeSchema = z.enum(["EMPLOYEES", "QLP", "SCHEDULE"]);

export const importPreviewRequestSchema = z.object({
  type: importTypeSchema,
  fileName: z.string().min(1).max(255),
  contentBase64: z.string().min(1),
  mapping: z.record(z.string(), z.string()).default({})
});

export const employeeStatusSchema = z.enum([
  "ACTIVE",
  "INACTIVE",
  "ON_LEAVE",
  "VACATION",
  "TERMINATED",
  "SCHEDULED_ADMISSION"
]);

export const employeeParitySchema = z.enum(["ODD", "EVEN"]);

export const employeeInputSchema = z.object({
  operationId: z.string().uuid(),
  functionId: z.string().uuid().nullable().optional(),
  name: z.string().min(2).max(180),
  identifier: z.string().min(1).max(80),
  initials: z.string().min(1).max(12),
  /** Professional council registration (e.g. CREA/CRM), when the role requires one. */
  council: z.string().max(80).nullable().optional(),
  employmentType: z.string().max(80).nullable().optional(),
  jobTitle: z.string().max(120).nullable().optional(),
  admissionDate: z.string().datetime().nullable().optional(),
  /** Last day of work (desligamento programado ou efetivo); empty = none planned. */
  terminationDate: z.string().datetime().nullable().optional(),
  status: employeeStatusSchema.default("ACTIVE"),
  workRegime: z.string().max(80).nullable().optional(),
  shift: z.string().max(80).nullable().optional(),
  /** Odd/even calendar-day rotation group. Leave empty for fixed weekday schedules. */
  parity: employeeParitySchema.nullable().optional(),
  /** Month (YYYY-MM) in which `parity` is true; defaults to the current month when parity is set. */
  parityReferenceMonth: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use o formato AAAA-MM")
    .nullable()
    .optional(),
  team: z.string().max(80).nullable().optional(),
  notes: z.string().max(2000).nullable().optional()
});

export const qlpKindSchema = z.enum(["CONTRACTUAL", "OPERATIONAL"]);

export const qlpRequirementInputSchema = z.object({
  functionId: z.string().uuid(),
  workRegime: z.string().max(80).nullable().optional(),
  shift: z.string().max(80).nullable().optional(),
  parity: z.string().max(80).nullable().optional(),
  team: z.string().max(80).nullable().optional(),
  quantity: z.number().int().min(0),
  criticality: z.string().max(80).nullable().optional()
});

export const qlpVersionInputSchema = z.object({
  operationId: z.string().uuid(),
  kind: qlpKindSchema,
  validFrom: z.string().datetime(),
  validTo: z.string().datetime().nullable().optional(),
  reason: z.string().min(2).max(500),
  requirements: z.array(qlpRequirementInputSchema).min(1)
});

export const positionInputSchema = z.object({
  operationId: z.string().uuid(),
  functionId: z.string().uuid(),
  workRegime: z.string().max(80).nullable().optional(),
  shift: z.string().max(80).nullable().optional(),
  parity: z.string().max(80).nullable().optional(),
  team: z.string().max(80).nullable().optional(),
  criticality: z.string().max(80).nullable().optional(),
  validFrom: z.string().datetime(),
  validTo: z.string().datetime().nullable().optional()
});

export const requirementKindSchema = z.enum(["DOCUMENT", "COMPETENCY"]);

export const aptitudeStatusSchema = z.enum(["GREEN", "YELLOW", "RED"]);

export const complianceRequirementInputSchema = z.object({
  operationId: z.string().uuid().nullable().optional(),
  functionId: z.string().uuid().nullable().optional(),
  kind: requirementKindSchema,
  code: z.string().min(1).max(80),
  name: z.string().min(2).max(180),
  description: z.string().max(2000).nullable().optional(),
  validityDays: z.number().int().positive().nullable().optional(),
  warningDays: z.number().int().min(0).default(30),
  required: z.boolean().default(true)
});

export const employeeDocumentInputSchema = z.object({
  employeeId: z.string().uuid(),
  requirementId: z.string().uuid(),
  issuedAt: z.string().datetime().nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  fileName: z.string().max(255).nullable().optional(),
  fileUrl: z.string().url().max(2048).nullable().optional(),
  notes: z.string().max(2000).nullable().optional()
});

export const competencyMatrixItemInputSchema = z.object({
  operationId: z.string().uuid().nullable().optional(),
  functionId: z.string().uuid(),
  competencyCode: z.string().min(1).max(80),
  competencyName: z.string().min(2).max(180),
  requiredLevel: z.number().int().min(1).max(5).default(1),
  validityDays: z.number().int().positive().nullable().optional(),
  warningDays: z.number().int().min(0).default(30),
  required: z.boolean().default(true)
});

export const employeeCompetencyInputSchema = z.object({
  employeeId: z.string().uuid(),
  competencyCode: z.string().min(1).max(80),
  competencyName: z.string().min(2).max(180),
  level: z.number().int().min(1).max(5).default(1),
  achievedAt: z.string().datetime().nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  notes: z.string().max(2000).nullable().optional()
});

export const evaluationStatusSchema = z.enum([
  "DRAFT",
  "IN_RH_REVIEW",
  "APPROVED",
  "REJECTED",
  "ARCHIVED"
]);

export const evaluationCriterionInputSchema = z.object({
  code: z.string().min(1).max(80),
  name: z.string().min(2).max(180),
  description: z.string().max(2000).nullable().optional(),
  weight: z.number().int().min(1).max(10).default(1)
});

export const evaluationScoreInputSchema = z.object({
  criterionId: z.string().uuid(),
  score: z.number().int().min(0).max(100),
  comment: z.string().max(2000).nullable().optional()
});

export const employeeEvaluationInputSchema = z.object({
  employeeId: z.string().uuid(),
  title: z.string().min(2).max(180),
  periodStart: z.string().datetime(),
  periodEnd: z.string().datetime(),
  notes: z.string().max(4000).nullable().optional(),
  scores: z.array(evaluationScoreInputSchema).default([])
});

export const evaluationTransitionInputSchema = z.object({
  status: z.enum(["IN_RH_REVIEW", "APPROVED", "REJECTED", "ARCHIVED"]),
  reason: z.string().max(1000).nullable().optional()
});

export const developmentPlanItemInputSchema = z.object({
  action: z.string().min(2).max(500),
  owner: z.string().max(160).nullable().optional(),
  dueAt: z.string().datetime().nullable().optional(),
  completedAt: z.string().datetime().nullable().optional()
});

export const developmentPlanInputSchema = z.object({
  employeeId: z.string().uuid(),
  evaluationId: z.string().uuid().nullable().optional(),
  title: z.string().min(2).max(180),
  description: z.string().max(4000).nullable().optional(),
  dueAt: z.string().datetime().nullable().optional(),
  items: z.array(developmentPlanItemInputSchema).default([])
});

export const calendarEventCategorySchema = z.enum([
  "VACATION",
  "LEAVE",
  "TRAINING",
  "ADMISSION",
  "TERMINATION",
  "TIME_OFF",
  "OTHER"
]);

export const eventTypeInputSchema = z.object({
  code: z.string().min(1).max(80),
  name: z.string().min(2).max(180),
  category: calendarEventCategorySchema,
  blocksAvailability: z.boolean().default(true),
  requiresApproval: z.boolean().default(false)
});

export const calendarEventInputSchema = z
  .object({
    typeId: z.string().uuid(),
    employeeId: z.string().uuid().nullable().optional(),
    operationId: z.string().uuid().nullable().optional(),
    title: z.string().min(2).max(180),
    startsAt: z.string().datetime(),
    endsAt: z.string().datetime(),
    allDay: z.boolean().default(false),
    notes: z.string().max(2000).nullable().optional()
  })
  .refine((value) => new Date(value.endsAt) >= new Date(value.startsAt), {
    message: "endsAt must be greater than or equal to startsAt",
    path: ["endsAt"]
  });

export const availabilityQuerySchema = z
  .object({
    employeeId: z.string().uuid(),
    startsAt: z.string().datetime(),
    endsAt: z.string().datetime()
  })
  .refine((value) => new Date(value.endsAt) >= new Date(value.startsAt), {
    message: "endsAt must be greater than or equal to startsAt",
    path: ["endsAt"]
  });

export const scheduleEngineInputSchema = z.object({
  operationId: z.string().uuid(),
  shift: z.string().max(80).nullable().optional(),
  parity: z.string().max(80).nullable().optional(),
  positions: z.array(
    z.object({
      id: z.string().min(1),
      functionId: z.string().min(1),
      shift: z.string().max(80).nullable().optional(),
      parity: z.string().max(80).nullable().optional(),
      team: z.string().max(80).nullable().optional()
    })
  ),
  employees: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string().min(1),
      functionId: z.string().nullable().optional(),
      shift: z.string().max(80).nullable().optional(),
      team: z.string().max(80).nullable().optional(),
      aptitude: z.object({
        status: aptitudeStatusSchema,
        reasonCodes: z.array(z.string().min(1))
      }),
      availability: z.object({
        available: z.boolean(),
        reasonCodes: z.array(z.string().min(1))
      })
    })
  ),
  teamRules: z
    .array(
      z.object({
        team: z.string().min(1).max(80),
        maxAssignments: z.number().int().positive().optional()
      })
    )
    .default([])
});

export const scheduleVersionInputSchema = z.object({
  operationId: z.string().uuid(),
  month: z.string().datetime(),
  engineInput: scheduleEngineInputSchema,
  overrideJustification: z.string().min(5).max(1000).nullable().optional()
});

export const scheduleTransitionInputSchema = z.object({
  status: z.enum(["IN_REVIEW", "APPROVED", "PUBLISHED", "ARCHIVED"]),
  reason: z.string().max(1000).nullable().optional(),
  overrideJustification: z.string().min(5).max(1000).nullable().optional()
});

export const reportKindSchema = z.enum(["INCONSISTENCIES", "GAPS"]);
