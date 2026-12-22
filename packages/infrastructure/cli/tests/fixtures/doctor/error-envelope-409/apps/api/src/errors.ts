export function conflict(res: { status: (code: number) => { json: (body: unknown) => void } }) {
  res.status(409).json({ message: "conflict" });
}
