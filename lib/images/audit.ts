import { run } from "@/lib/db";

export type ImageAuditEntity = "product" | "candidate" | "source" | "catalog";

export async function logImageAudit({
  entityType,
  entityId = null,
  action,
  actorUserId = null,
  detail = "",
}: {
  entityType: ImageAuditEntity;
  entityId?: number | null;
  action: string;
  actorUserId?: number | null;
  detail?: string;
}): Promise<void> {
  await run(
    `INSERT INTO image_audit_log (entity_type, entity_id, action, actor_user_id, detail)
     VALUES (?, ?, ?, ?, ?)`,
    [entityType, entityId, action.slice(0, 80), actorUserId, detail.slice(0, 1000)],
  );
}
