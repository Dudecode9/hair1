import {
  createService,
  deleteService,
  listServices,
  updateService,
} from "../services/serviceService.js";
import { createAuditLog } from "../services/auditLogService.js";
import { getRequestMeta } from "../utils/requestContext.js";

function sendServiceError(res, error, fallbackMessage) {
  const status = error.statusCode || 500;
  return res.status(status).json({
    success: false,
    message: error.statusCode ? error.message : fallbackMessage,
    code: error.code || undefined,
  });
}

async function auditServiceChange(req, service, eventType, message, metadata = {}) {
  const { ip, userAgent } = getRequestMeta(req);
  await createAuditLog({
    category: "audit",
    eventType,
    actorUserId: req.user?.id,
    actorEmail: req.user?.email,
    actorRole: req.user?.role,
    targetType: "service",
    targetId: String(service.id),
    status: "success",
    message,
    ip,
    userAgent,
    metadata,
  });
}

export async function fetchPublicServices(req, res) {
  try {
    const services = await listServices();
    res.json({ success: true, services });
  } catch {
    res.status(500).json({ success: false, message: "Не удалось загрузить услуги" });
  }
}

export async function fetchDirectorServices(req, res) {
  try {
    const includeInactive = (req.validated?.query || req.query).includeInactive !== "false";
    const services = await listServices({ includeInactive });
    res.json({ success: true, services });
  } catch {
    res.status(500).json({ success: false, message: "Не удалось загрузить услуги" });
  }
}

export async function createDirectorService(req, res) {
  try {
    const service = await createService(req.validated?.body || req.body);
    await auditServiceChange(
      req,
      service,
      "service.created",
      `Service ${service.id} created`,
      { name: service.name, price: service.price, sortOrder: service.sort_order }
    );
    res.status(201).json({ success: true, service });
  } catch (error) {
    sendServiceError(res, error, "Не удалось создать услугу");
  }
}

export async function updateDirectorService(req, res) {
  try {
    const { id } = req.validated?.params || req.params;
    const changes = req.validated?.body || req.body;
    const service = await updateService(id, changes);
    const eventType = changes.isActive === false
      ? "service.disabled"
      : changes.isActive === true
        ? "service.enabled"
        : "service.updated";
    await auditServiceChange(
      req,
      service,
      eventType,
      `Service ${service.id} updated`,
      { changes, name: service.name }
    );
    res.json({ success: true, service });
  } catch (error) {
    sendServiceError(res, error, "Не удалось изменить услугу");
  }
}

export async function deleteDirectorService(req, res) {
  try {
    const { id } = req.validated?.params || req.params;
    const service = await deleteService(id);
    await auditServiceChange(
      req,
      service,
      "service.deleted",
      `Service ${service.id} deleted`,
      { name: service.name }
    );
    res.json({ success: true });
  } catch (error) {
    sendServiceError(res, error, "Не удалось удалить услугу");
  }
}
