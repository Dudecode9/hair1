import {
  createTicket,
  getAllTickets,
  completeTicket,
  getCompletedTickets,
  clearCompletedTickets,
  restoreCompletedTicket,
  markTicketInProgress,
  deleteTicket,
  markTicketViewed,
  moveTicketToOrder,
} from "../services/ticketService.js";
import { createAuditLog } from "../services/auditLogService.js";
import { getRequestMeta } from "../utils/requestContext.js";

function areTicketSubmissionsDisabled() {
  return process.env.DISABLE_TICKET_SUBMISSIONS === "true";
}

export async function submitTicket(req, res) {
  const { email, clientName, phone, serviceId, message, category } = req.validated?.body || req.body;
  const { ip, userAgent } = getRequestMeta(req);

  try {
    if (areTicketSubmissionsDisabled()) {
      return res.json({
        success: true,
        ticket: {
          id: null,
          status: "accepted",
        },
      });
    }

    const ticket = await createTicket(email, clientName, phone, serviceId, message, category);
    await createAuditLog({
      category: "audit",
      eventType: "ticket.created",
      targetType: "ticket",
      targetId: String(ticket.id),
      status: "success",
      message: `Ticket ${ticket.id} created`,
      ip,
      userAgent,
      metadata: {
        email: ticket.email,
        clientName: ticket.client_name,
        status: ticket.status,
        category: ticket.category,
        serviceId: ticket.service_id,
        serviceName: ticket.service_name,
        priority: ticket.priority,
        slaDueAt: ticket.sla_due_at,
      },
    });
    res.json({ success: true, ticket });
  } catch (error) {
    const status = error.code === "SERVICE_UNAVAILABLE" ? 400 : 500;
    res.status(status).json({
      success: false,
      message: status === 400 ? error.message : "Failed to submit ticket",
    });
  }
}

export async function fetchTickets(req, res) {
  try {
    const tickets = await getAllTickets(req.query);
    res.json({ success: true, ...tickets });
  } catch {
    res.status(500).json({ success: false, message: "Failed to load tickets" });
  }
}

export async function fetchCompletedTickets(req, res) {
  try {
    const tickets = await getCompletedTickets(req.query);
    res.json({ success: true, ...tickets });
  } catch {
    res.status(500).json({ success: false, message: "Failed to load completed tickets" });
  }
}

export async function startTicket(req, res) {
  const { id } = req.validated?.params || req.params;
  const adminEmail = req.user?.email;
  const { ip, userAgent } = getRequestMeta(req);

  try {
    const ticket = await markTicketInProgress(id, adminEmail);
    await createAuditLog({
      category: "audit",
      eventType: "ticket.in_progress",
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "ticket",
      targetId: String(id),
      status: "success",
      message: `Ticket ${id} moved to in_progress`,
      ip,
      userAgent,
      metadata: { status: ticket.status, adminEmail: ticket.admin_email },
    });
    res.json({ success: true, ticket });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function deleteActiveTicket(req, res) {
  const { id } = req.validated?.params || req.params;
  const { ip, userAgent } = getRequestMeta(req);

  try {
    const result = await deleteTicket(id);
    await createAuditLog({
      category: "audit",
      eventType: "ticket.deleted",
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "ticket",
      targetId: String(id),
      status: "success",
      message: `Ticket ${id} deleted`,
      ip,
      userAgent,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function viewTicket(req, res) {
  const { id } = req.validated?.params || req.params;
  const { ip, userAgent } = getRequestMeta(req);

  try {
    const ticket = await markTicketViewed(id);
    await createAuditLog({
      category: "audit",
      eventType: "ticket.viewed",
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "ticket",
      targetId: String(id),
      status: "success",
      message: `Ticket ${id} marked as viewed`,
      ip,
      userAgent,
    });
    res.json({ success: true, ticket });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function createOrderFromTicket(req, res) {
  const { id } = req.validated?.params || req.params;
  const details = req.validated?.body || req.body;
  const { ip, userAgent } = getRequestMeta(req);

  try {
    const ticket = await moveTicketToOrder(id, req.user?.email, details);
    await createAuditLog({
      category: "audit",
      eventType: "ticket.order.created",
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "ticket",
      targetId: String(id),
      status: "success",
      message: `Ticket ${id} moved to order`,
      ip,
      userAgent,
      metadata: {
        appointmentAt: ticket.appointment_at,
        price: ticket.price,
      },
    });
    res.json({ success: true, ticket });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function closeTicket(req, res) {
  const { id } = req.validated?.params || req.params;
  const adminEmail = req.user?.email;
  const { ip, userAgent } = getRequestMeta(req);

  try {
    const result = await completeTicket(id, adminEmail);
    await createAuditLog({
      category: "audit",
      eventType: "ticket.closed",
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "ticket",
      targetId: String(id),
      status: "success",
      message: `Ticket ${id} closed`,
      ip,
      userAgent,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function clearCompleted(req, res) {
  const { ip, userAgent } = getRequestMeta(req);

  try {
    await clearCompletedTickets();
    await createAuditLog({
      category: "audit",
      eventType: "ticket.completed.cleared",
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "completed_tickets",
      status: "success",
      message: "Completed tickets cleared",
      ip,
      userAgent,
    });
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, message: "Failed to clear completed tickets" });
  }
}

export async function restoreCompleted(req, res) {
  const { id } = req.validated?.params || req.params;
  const { ip, userAgent } = getRequestMeta(req);

  try {
    const result = await restoreCompletedTicket(id);
    await createAuditLog({
      category: "audit",
      eventType: "ticket.restored",
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "completed_ticket",
      targetId: String(id),
      status: "success",
      message: `Completed ticket ${id} restored`,
      ip,
      userAgent,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}
