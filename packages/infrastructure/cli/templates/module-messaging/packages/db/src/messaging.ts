import { commsMessages, outboxMessages } from "./schema.js";

export async function listOutboxMessages(db: any) {
  return db.select().from(outboxMessages);
}

export async function listCommsMessages(db: any) {
  return db.select().from(commsMessages);
}
