type PrismaErrorLike = {
  code?: string;
};

function prismaCode(error: unknown): string | undefined {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as PrismaErrorLike).code;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}

export function isUniqueViolation(error: unknown): boolean {
  return prismaCode(error) === "P2002";
}

export function isRecordNotFound(error: unknown): boolean {
  return prismaCode(error) === "P2025";
}

export function isForeignKeyViolation(error: unknown): boolean {
  return prismaCode(error) === "P2003";
}