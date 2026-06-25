import {
  registerDirector,
  loginDirector,
  updateDirectorPassword,
  getSpecialistPerformance,
} from "../services/directorService.js";
import {
  applyCategoryPriorityToActiveTickets,
  getCategoryPrioritySettings,
  updateCategoryPriority,
  updateTicketPriority,
} from "../services/ticketService.js";
import { createAuditLog } from "../services/auditLogService.js";
import { revokeRefreshTokensForUser } from "../services/authService.js";
import { endUserSessionsForUser } from "../services/userSessionService.js";
import { clearAuthCookies } from "../utils/cookies.js";
import { getRequestMeta } from "../utils/requestContext.js";

export async function directorRegister(req, res) {
  const { email, password } = req.validated?.body || req.body;
  const { ip, userAgent } = getRequestMeta(req);

  try {
    const director = await registerDirector(email, password);
    await createAuditLog({
      category: "audit",
      eventType: "director.created",
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "director",
      targetId: String(director.id),
      status: "success",
      message: `Director ${director.email} created`,
      ip,
      userAgent,
    });
    res.json({ success: true, director });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to register director" });
  }
}

export async function directorLogin(req, res) {
  const { email, password } = req.validated?.body || req.body;

  try {
    const director = await loginDirector(email, password);
    if (!director) {
      return res.json({ success: false, message: "Invalid email or password" });
    }

    res.json({ success: true, director });
  } catch (err) {
    res.status(500).json({ success: false, message: "Login failed" });
  }
}

export async function changeDirectorPassword(req, res) {
  const { newPassword } = req.validated?.body || req.body;
  const { ip, userAgent } = getRequestMeta(req);

  try {
    const director = await updateDirectorPassword(req.user?.email, newPassword);

    if (!director) {
      return res.status(404).json({ success: false, message: "Director not found" });
    }

    await Promise.all([
      revokeRefreshTokensForUser(director.id, "director"),
      endUserSessionsForUser(director.id, "director"),
    ]);
    clearAuthCookies(res);

    await createAuditLog({
      category: "audit",
      eventType: "director.password.changed",
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "director",
      targetId: String(director.id),
      status: "success",
      message: `Director password changed for ${director.email}`,
      ip,
      userAgent,
    });

    res.json({
      success: true,
      director,
      message: "Пароль директора изменён. Все активные сессии завершены.",
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Password update failed" });
  }
}

export async function specialistPerformance(req, res) {
  try {
    const data = await getSpecialistPerformance();
    res.json({ success: true, ...data });
  } catch {
    res.status(500).json({ success: false, message: "Failed to load specialist performance" });
  }
}

export async function fetchCategoryPriorities(req, res) {
  try {
    const settings = await getCategoryPrioritySettings();
    res.json({ success: true, settings });
  } catch {
    res.status(500).json({ success: false, message: "Failed to load category priorities" });
  }
}

export async function changeCategoryPriority(req, res) {
  const { category } = req.validated?.params || req.params;
  const { priority } = req.validated?.body || req.body;
  const { ip, userAgent } = getRequestMeta(req);

  try {
    const setting = await updateCategoryPriority(category, priority);
    await createAuditLog({
      category: "audit",
      eventType: "category.priority.changed",
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "category",
      targetId: setting.category,
      status: "success",
      message: `Priority for category ${setting.category} changed to ${setting.priority}`,
      ip,
      userAgent,
    });
    res.json({ success: true, setting });
  } catch {
    res.status(500).json({ success: false, message: "Failed to update category priority" });
  }
}

export async function applyCategoryPriority(req, res) {
  const { category } = req.validated?.params || req.params;
  const { priority } = req.validated?.body || req.body;
  const { ip, userAgent } = getRequestMeta(req);

  try {
    const tickets = await applyCategoryPriorityToActiveTickets(category, priority);
    await createAuditLog({
      category: "audit",
      eventType: "category.priority.applied",
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "category",
      targetId: category,
      status: "success",
      message: `Priority ${priority} applied to ${tickets.length} active ${category} tickets`,
      ip,
      userAgent,
      metadata: { priority, affectedTickets: tickets.length },
    });
    res.json({ success: true, affectedTickets: tickets.length, tickets });
  } catch {
    res.status(500).json({ success: false, message: "Failed to apply category priority" });
  }
}

export async function changeTicketPriority(req, res) {
  const { id } = req.validated?.params || req.params;
  const { priority } = req.validated?.body || req.body;
  const { ip, userAgent } = getRequestMeta(req);

  try {
    const ticket = await updateTicketPriority(id, priority);
    await createAuditLog({
      category: "audit",
      eventType: "ticket.priority.changed",
      actorUserId: req.user?.id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      targetType: "ticket",
      targetId: String(ticket.id),
      status: "success",
      message: `Ticket ${ticket.id} priority changed to ${ticket.priority}`,
      ip,
      userAgent,
      metadata: {
        priority: ticket.priority,
        slaDueAt: ticket.sla_due_at,
      },
    });
    res.json({ success: true, ticket });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || "Failed to update ticket priority" });
  }
}
