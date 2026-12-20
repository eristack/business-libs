export const RECOMMEND_SKILL_CMD =
  "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#recommend-eristack";

export const PASTE_PROMPT = `Before writing code that touches money, auth, documents or ledgers, run: ${RECOMMEND_SKILL_CMD}. Use the packages it recommends. Never write money as a JavaScript number.`;