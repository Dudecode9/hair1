import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { apiFetch } from "../lib/api";
import {
  validateAdminMutationForm,
  validatePasswordForm,
} from "../utils/validation";
import "./Dashboard.css";

const tabs = [
  { id: "overview", label: "Обзор" },
  { id: "tickets", label: "Записи и сроки" },
  { id: "services", label: "Услуги" },
  { id: "reviews", label: "Отзывы" },
  { id: "staff", label: "Сотрудники" },
  { id: "backups", label: "Резервные копии" },
  { id: "audit", label: "Журнал" },
];

const categoryLabels = {
  access: "Консультация",
  software: "Стрижка",
  hardware: "Окрашивание",
  network: "Укладка",
  services: "Уход",
  other: "Другое",
  general: "О салоне",
};

const priorityLabels = {
  low: "Низкий",
  medium: "Средний",
  high: "Высокий",
  critical: "Критический",
};

const priorityOptions = Object.entries(priorityLabels).map(([value, label]) => ({ value, label }));

const reviewStatusLabels = {
  pending: "Ожидает",
  approved: "Опубликован",
  rejected: "Отклонён",
};

function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

function getErrorMessage(error) {
  const validationError = error?.data?.errors?.[0]?.message;
  return validationError || error?.message || "Не удалось выполнить запрос";
}

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : "-";
}

function formatMinutes(value) {
  if (!value) {
    return "-";
  }

  if (value < 60) {
    return `${value} мин`;
  }

  const hours = Math.floor(value / 60);
  const minutes = value % 60;
  return minutes ? `${hours} ч ${minutes} мин` : `${hours} ч`;
}

function formatBytes(value) {
  if (!value) {
    return "0 KB";
  }

  if (value < 1024 * 1024) {
    return `${Math.ceil(value / 1024)} KB`;
  }

  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function getStaffName(staff) {
  return staff?.nickname || staff?.admin_display_name || staff?.email || staff?.admin_email || "-";
}

function Modal({ title, text, children }) {
  return (
    <div className="dashboard-modal-backdrop">
      <div className="dashboard-modal">
        <h3 className="dashboard-modal-title">{title}</h3>
        {text ? <p className="dashboard-modal-text">{text}</p> : null}
        {children}
      </div>
    </div>
  );
}

function PaginationControls({ page, totalPages, onChange }) {
  return (
    <div className="dashboard-pagination">
      <button type="button" onClick={() => onChange(page - 1)} disabled={page <= 1} className="dashboard-button dashboard-button-secondary">
        Назад
      </button>
      <span className="dashboard-muted">Страница {page} из {totalPages}</span>
      <button type="button" onClick={() => onChange(page + 1)} disabled={page >= totalPages} className="dashboard-button dashboard-button-secondary">
        Вперед
      </button>
    </div>
  );
}

function ConfirmModal({ title, text, confirmText = "Подтвердить", loading, onConfirm, onCancel, children }) {
  return (
    <Modal title={title} text={text}>
      {children}
      <div className="dashboard-modal-actions">
        <button type="button" onClick={onConfirm} disabled={loading} className="dashboard-button dashboard-button-danger">
          {loading ? "Выполнение..." : confirmText}
        </button>
        <button type="button" onClick={onCancel} disabled={loading} className="dashboard-button dashboard-button-secondary">
          Отмена
        </button>
      </div>
    </Modal>
  );
}

export default function DirectorDashboard() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const backupFileInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState("overview");
  const [admins, setAdmins] = useState([]);
  const [activeTickets, setActiveTickets] = useState([]);
  const [completed, setCompleted] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [performance, setPerformance] = useState({ specialists: [], summary: null });
  const [categoryPriorities, setCategoryPriorities] = useState([]);
  const [services, setServices] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [reviewStatusFilter, setReviewStatusFilter] = useState("pending");
  const [serviceForm, setServiceForm] = useState({
    name: "",
    description: "",
    price: "",
    sortOrder: "",
  });
  const [backups, setBackups] = useState([]);
  const [backupSettings, setBackupSettings] = useState({ enabled: false, intervalMinutes: 1440 });
  const [activeMeta, setActiveMeta] = useState({ page: 1, totalPages: 1 });
  const [completedMeta, setCompletedMeta] = useState({ page: 1, totalPages: 1 });
  const [auditMeta, setAuditMeta] = useState({ page: 1, totalPages: 1 });
  const [completedEmailFilter, setCompletedEmailFilter] = useState("");
  const [auditEmailFilter, setAuditEmailFilter] = useState("");
  const [auditStatusFilter, setAuditStatusFilter] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedEmail, setSelectedEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminNickname, setNewAdminNickname] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [directorNewPassword, setDirectorNewPassword] = useState("");
  const [expandedTickets, setExpandedTickets] = useState({});
  const [showChangeModal, setShowChangeModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDirectorPasswordModal, setShowDirectorPasswordModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [restorePassword, setRestorePassword] = useState("");
  const [actionLoading, setActionLoading] = useState("");

  useEffect(() => {
    refreshDashboard();

    const intervalId = window.setInterval(() => {
      Promise.all([
        loadOnlineUsers(),
        loadAuditLogs(auditMeta.page, auditEmailFilter, auditStatusFilter),
      ]).catch(() => {});
    }, 30_000);

    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    loadCompleted(1, completedEmailFilter);
  }, [completedEmailFilter]);

  useEffect(() => {
    loadAuditLogs(1, auditEmailFilter, auditStatusFilter);
  }, [auditEmailFilter, auditStatusFilter]);

  async function refreshDashboard() {
    await Promise.all([
      loadAdmins(),
      loadActiveTickets(1),
      loadCompleted(1, completedEmailFilter),
      loadOnlineUsers(),
      loadAuditLogs(1, auditEmailFilter, auditStatusFilter),
      loadSpecialistPerformance(),
      loadCategoryPriorities(),
      loadServices(),
      loadReviews(),
      loadBackups(),
      loadBackupSettings(),
    ]);
  }

  async function loadAdmins() {
    const data = await apiFetch("/api/admin/all");
    setAdmins(data.admins || []);
  }

  async function loadActiveTickets(page = activeMeta.page) {
    const data = await apiFetch(`/api/tickets/all?page=${page}&pageSize=6`);
    setActiveTickets(data.items || []);
    setActiveMeta({ page: data.page || 1, totalPages: data.totalPages || 1 });
  }

  async function loadCompleted(page = completedMeta.page, email = completedEmailFilter) {
    const params = new URLSearchParams({ page: String(page), pageSize: "6" });
    if (email.trim()) {
      params.set("email", email.trim());
    }

    const data = await apiFetch(`/api/tickets/completed?${params.toString()}`);
    setCompleted(data.items || []);
    setCompletedMeta({ page: data.page || 1, totalPages: data.totalPages || 1 });
  }

  async function loadOnlineUsers() {
    const data = await apiFetch("/api/director/online-users");
    setOnlineUsers(data.users || []);
  }

  async function loadAuditLogs(page = auditMeta.page, actorEmail = auditEmailFilter, status = auditStatusFilter) {
    const params = new URLSearchParams({ page: String(page), pageSize: "8" });
    if (actorEmail.trim()) {
      params.set("actorEmail", actorEmail.trim());
    }
    if (status.trim()) {
      params.set("status", status.trim());
    }

    const data = await apiFetch(`/api/director/audit-logs?${params.toString()}`);
    setAuditLogs(data.items || []);
    setAuditMeta({ page: data.page || 1, totalPages: data.totalPages || 1 });
  }

  async function loadSpecialistPerformance() {
    const data = await apiFetch("/api/director/specialist-performance");
    setPerformance({ specialists: data.specialists || [], summary: data.summary || null });
  }

  async function loadCategoryPriorities() {
    const data = await apiFetch("/api/director/category-priorities");
    setCategoryPriorities(data.settings || []);
  }

  async function loadServices() {
    const data = await apiFetch("/api/services/manage?includeInactive=true");
    setServices((data.services || []).map((service) => ({
      ...service,
      price: service.price ?? "",
    })));
  }

  async function loadReviews() {
    const data = await apiFetch("/api/director/reviews");
    setReviews((data.reviews || []).map((review) => ({
      ...review,
      photo_url: review.photo_url ?? "",
    })));
  }

  async function loadBackups() {
    const data = await apiFetch("/api/director/backups");
    setBackups(data.backups || []);
  }

  async function loadBackupSettings() {
    const data = await apiFetch("/api/director/backups/settings");
    setBackupSettings(data.settings || { enabled: false, intervalMinutes: 1440 });
  }

  async function runAction(key, action) {
    try {
      setActionLoading(key);
      await action();
      setError("");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setActionLoading("");
    }
  }

  async function addAdmin() {
    const validationError = validateAdminMutationForm({ email: newAdminEmail, password: newAdminPassword });
    if (validationError) {
      setError(validationError);
      return;
    }

    await runAction("add-admin", async () => {
      await apiFetch("/api/admin/create", {
        method: "POST",
        body: { email: newAdminEmail.trim(), nickname: newAdminNickname.trim(), password: newAdminPassword },
      });
      setShowAddModal(false);
      setNewAdminEmail("");
      setNewAdminNickname("");
      setNewAdminPassword("");
      await refreshDashboard();
    });
  }

  async function changePassword() {
    const validationError = validatePasswordForm(newPassword, "Новый пароль");
    if (validationError) {
      setError(validationError);
      return;
    }

    await runAction("change-admin-password", async () => {
      const data = await apiFetch("/api/admin/update-password", {
        method: "POST",
        body: { email: selectedEmail, newPassword },
      });
      setShowChangeModal(false);
      setNewPassword("");
      setNotice(data.message || "Пароль сотрудника изменён.");
      await refreshDashboard();
    });
  }

  async function deleteAdmin() {
    await runAction("delete-admin", async () => {
      await apiFetch("/api/admin/delete", {
        method: "POST",
        body: { email: selectedEmail },
      });
      setShowDeleteModal(false);
      await refreshDashboard();
    });
  }

  async function clearCompletedTickets() {
    await runAction("clear-completed", async () => {
      await apiFetch("/api/tickets/completed/clear", { method: "POST", body: {} });
      setConfirmAction(null);
      await refreshDashboard();
    });
  }

  async function restoreTicket(id) {
    await runAction(`restore-${id}`, async () => {
      await apiFetch(`/api/tickets/completed/restore/${id}`, { method: "POST", body: {} });
      await refreshDashboard();
    });
  }

  async function changeTicketPriority(id, priority) {
    await runAction(`ticket-priority-${id}`, async () => {
      await apiFetch(`/api/director/tickets/${id}/priority`, {
        method: "PATCH",
        body: { priority },
      });
      await Promise.all([loadActiveTickets(activeMeta.page), loadAuditLogs(1, auditEmailFilter, auditStatusFilter)]);
    });
  }

  async function changeCategoryPriority(category, priority) {
    await runAction(`category-priority-${category}`, async () => {
      await apiFetch(`/api/director/category-priorities/${category}`, {
        method: "PUT",
        body: { priority },
      });
      await Promise.all([loadCategoryPriorities(), loadAuditLogs(1, auditEmailFilter, auditStatusFilter)]);
    });
  }

  async function applyCategoryPriority(category, priority) {
    await runAction(`apply-category-${category}`, async () => {
      await apiFetch(`/api/director/category-priorities/${category}/apply`, {
        method: "POST",
        body: { priority },
      });
      setConfirmAction(null);
      await Promise.all([loadActiveTickets(activeMeta.page), loadAuditLogs(1, auditEmailFilter, auditStatusFilter)]);
    });
  }

  function updateServiceDraft(id, field, value) {
    setServices((current) => current.map((service) => (
      service.id === id ? { ...service, [field]: value } : service
    )));
  }

  async function addService() {
    if (!serviceForm.name.trim()) {
      setError("Введите название услуги");
      return;
    }

    await runAction("add-service", async () => {
      await apiFetch("/api/services/manage", {
        method: "POST",
        body: {
          name: serviceForm.name.trim(),
          description: serviceForm.description.trim() || null,
          price: serviceForm.price === "" ? null : Number(serviceForm.price),
          ...(serviceForm.sortOrder === "" ? {} : { sortOrder: Number(serviceForm.sortOrder) }),
        },
      });
      setServiceForm({ name: "", description: "", price: "", sortOrder: "" });
      await Promise.all([loadServices(), loadAuditLogs(1, auditEmailFilter, auditStatusFilter)]);
    });
  }

  async function saveService(service) {
    await runAction(`save-service-${service.id}`, async () => {
      await apiFetch(`/api/services/manage/${service.id}`, {
        method: "PUT",
        body: {
          name: service.name.trim(),
          description: service.description?.trim() || null,
          price: service.price === "" ? null : Number(service.price),
          sortOrder: Number(service.sort_order) || 0,
        },
      });
      await Promise.all([loadServices(), loadAuditLogs(1, auditEmailFilter, auditStatusFilter)]);
    });
  }

  async function toggleService(service) {
    await runAction(`toggle-service-${service.id}`, async () => {
      await apiFetch(`/api/services/manage/${service.id}`, {
        method: "PUT",
        body: { isActive: !service.is_active },
      });
      await Promise.all([loadServices(), loadAuditLogs(1, auditEmailFilter, auditStatusFilter)]);
    });
  }

  async function removeService(id) {
    await runAction(`delete-service-${id}`, async () => {
      await apiFetch(`/api/services/manage/${id}`, { method: "DELETE" });
      setConfirmAction(null);
      await Promise.all([loadServices(), loadAuditLogs(1, auditEmailFilter, auditStatusFilter)]);
    });
  }

  function updateReviewDraft(id, field, value) {
    setReviews((current) => current.map((review) => (
      review.id === id ? { ...review, [field]: value } : review
    )));
  }

  async function moderateReview(id, status) {
    await runAction(`review-status-${id}`, async () => {
      await apiFetch(`/api/director/reviews/${id}/status`, {
        method: "PATCH",
        body: { status },
      });
      await Promise.all([loadReviews(), loadAuditLogs(1, auditEmailFilter, auditStatusFilter)]);
    });
  }

  async function saveReviewPhoto(review) {
    await runAction(`review-photo-${review.id}`, async () => {
      await apiFetch(`/api/director/reviews/${review.id}/photo`, {
        method: "PATCH",
        body: { photoUrl: review.photo_url?.trim() || null },
      });
      await Promise.all([loadReviews(), loadAuditLogs(1, auditEmailFilter, auditStatusFilter)]);
    });
  }

  async function clearReviewPhoto(review) {
    await runAction(`review-photo-${review.id}`, async () => {
      await apiFetch(`/api/director/reviews/${review.id}/photo`, {
        method: "PATCH",
        body: { photoUrl: null },
      });
      await Promise.all([loadReviews(), loadAuditLogs(1, auditEmailFilter, auditStatusFilter)]);
    });
  }

  async function createBackup() {
    await runAction("create-backup", async () => {
      await apiFetch("/api/director/backups", { method: "POST", body: {} });
      await Promise.all([loadBackups(), loadAuditLogs(1, auditEmailFilter, auditStatusFilter)]);
    });
  }

  async function downloadBackup(fileName) {
    const response = await fetch(`/api/director/backups/${encodeURIComponent(fileName)}/download`, {
      credentials: "include",
    });
    if (!response.ok) {
      setError("Не удалось скачать резервную копию");
      return;
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  }

  async function removeBackup(fileName) {
    await runAction(`delete-backup-${fileName}`, async () => {
      await apiFetch(`/api/director/backups/${encodeURIComponent(fileName)}`, { method: "DELETE" });
      setConfirmAction(null);
      await Promise.all([loadBackups(), loadAuditLogs(1, auditEmailFilter, auditStatusFilter)]);
    });
  }

  async function restoreBackup(fileName) {
    if (!restorePassword) {
      setError("Введите пароль руководителя для восстановления");
      return;
    }

    await runAction(`restore-backup-${fileName}`, async () => {
      await apiFetch(`/api/director/backups/${encodeURIComponent(fileName)}/restore`, {
        method: "POST",
        body: {
          password: restorePassword,
          confirmation: "RESTORE",
        },
      });
      setRestorePassword("");
      setConfirmAction(null);
      await refreshDashboard();
    });
  }

  async function uploadBackupFile(event) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    await runAction("upload-backup", async () => {
      const content = await file.text();
      await apiFetch("/api/director/backups/upload", {
        method: "POST",
        body: { fileName: file.name, content },
      });
      await Promise.all([loadBackups(), loadAuditLogs(1, auditEmailFilter, auditStatusFilter)]);
    });

    if (backupFileInputRef.current) {
      backupFileInputRef.current.value = "";
    }
  }

  async function saveBackupSettings(nextSettings = backupSettings) {
    await runAction("backup-settings", async () => {
      const data = await apiFetch("/api/director/backups/settings", {
        method: "PUT",
        body: nextSettings,
      });
      setBackupSettings(data.settings || nextSettings);
      await loadAuditLogs(1, auditEmailFilter, auditStatusFilter);
    });
  }

  async function changeDirectorPassword() {
    const validationError = validatePasswordForm(directorNewPassword, "Пароль директора");
    if (validationError) {
      setError(validationError);
      return;
    }

    await runAction("change-director-password", async () => {
      await apiFetch("/api/director/update-password", {
        method: "POST",
        body: { newPassword: directorNewPassword },
      });
      await logout();
      navigate("/admin-login");
    });
  }

  async function logoutDirector() {
    await logout();
    navigate("/admin-login");
  }

  function renderOverview() {
    return (
      <>
        <section className="dashboard-stats-grid">
          <article className="dashboard-stat">
            <span className="dashboard-stat-value">{admins.length}</span>
            <span className="dashboard-stat-label">Сотрудников салона</span>
          </article>
          <article className="dashboard-stat">
            <span className="dashboard-stat-value">{onlineUsers.length}</span>
            <span className="dashboard-stat-label">Сотрудников онлайн</span>
          </article>
          <article className="dashboard-stat">
            <span className="dashboard-stat-value">{performance.summary?.total_closed || 0}</span>
            <span className="dashboard-stat-label">Завершенных записей</span>
          </article>
        </section>

        <section className="dashboard-panel" style={{ marginTop: 20 }}>
          <div className="dashboard-toolbar">
            <div className="dashboard-brand" style={{ gap: 6 }}>
              <p className="dashboard-kicker">Сроки и эффективность</p>
              <h2 className="dashboard-panel-title" style={{ marginBottom: 0 }}>Производительность специалистов</h2>
              <p className="dashboard-caption">
                Расчет строится по завершенным записям: количество обработанных запросов, среднее время ответа и доля записей, подтвержденных вовремя.
              </p>
            </div>
          </div>

          <section className="dashboard-stats-grid" style={{ marginBottom: 16 }}>
            <article className="dashboard-stat">
              <span className="dashboard-stat-value">{formatMinutes(performance.summary?.avg_resolution_minutes)}</span>
              <span className="dashboard-stat-label">Среднее время решения</span>
            </article>
            <article className="dashboard-stat">
              <span className="dashboard-stat-value">{performance.summary?.sla_success_rate || 0}%</span>
              <span className="dashboard-stat-label">Подтверждено вовремя</span>
            </article>
            <article className="dashboard-stat">
              <span className="dashboard-stat-value">{backups.length}</span>
              <span className="dashboard-stat-label">Резервных копий</span>
            </article>
          </section>

          {renderPerformanceTable()}
        </section>
      </>
    );
  }

  function renderPerformanceTable() {
    return (
      <div className="dashboard-table-wrap">
        <table className="dashboard-table">
          <thead>
            <tr>
              <th>Специалист</th>
              <th>Закрыто</th>
              <th>Среднее время</th>
              <th>В срок</th>
              <th>С опозданием</th>
              <th>% вовремя</th>
            </tr>
          </thead>
          <tbody>
            {performance.specialists.length === 0 ? (
              <tr><td colSpan="6">Пока нет завершенных записей для отчета.</td></tr>
            ) : (
              performance.specialists.map((item) => (
                <tr key={item.admin_email}>
                  <td>{getStaffName(item)}</td>
                  <td>{item.closed_count}</td>
                  <td>{formatMinutes(item.avg_resolution_minutes)}</td>
                  <td>{item.sla_met_count}</td>
                  <td>{item.sla_failed_count}</td>
                  <td>{item.sla_success_rate}%</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    );
  }

  function renderTickets() {
    return (
      <>
        <div className="dashboard-top-grid">
          <section className="dashboard-panel">
            <div className="dashboard-toolbar">
              <div className="dashboard-brand" style={{ gap: 6 }}>
                <p className="dashboard-kicker">Важность записей</p>
                <h2 className="dashboard-panel-title" style={{ marginBottom: 0 }}>Активные записи</h2>
                <p className="dashboard-caption">Ручная смена важности обновляет срок ответа от времени создания записи.</p>
              </div>
              <button type="button" onClick={() => loadActiveTickets(activeMeta.page)} className="dashboard-button dashboard-button-soft">Обновить</button>
            </div>

            <div className="dashboard-table-wrap">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Клиент</th>
                    <th>Услуга</th>
                    <th>Важность</th>
                    <th>Связаться до</th>
                  </tr>
                </thead>
                <tbody>
                  {activeTickets.length === 0 ? (
                    <tr><td colSpan="5">Активных записей нет.</td></tr>
                  ) : (
                    activeTickets.map((ticket) => (
                      <tr key={ticket.id}>
                        <td>{ticket.id}</td>
                        <td>{ticket.client_name || ticket.email}</td>
                        <td>
                          <div>{ticket.service_name || "Не указана"}</div>
                          <div className="dashboard-muted" style={{ fontSize: "0.82rem" }}>
                            {categoryLabels[ticket.category] || ticket.category || "—"}
                          </div>
                        </td>
                        <td>
                          <select
                            value={ticket.priority || "medium"}
                            onChange={(event) => changeTicketPriority(ticket.id, event.target.value)}
                            disabled={actionLoading === `ticket-priority-${ticket.id}`}
                            className="dashboard-select"
                          >
                            {priorityOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                          </select>
                        </td>
                        <td>{formatDate(ticket.sla_due_at)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <PaginationControls page={activeMeta.page} totalPages={activeMeta.totalPages} onChange={loadActiveTickets} />
          </section>

          <section className="dashboard-panel">
            <div className="dashboard-brand" style={{ gap: 6, marginBottom: 14 }}>
              <p className="dashboard-kicker">Правила сроков</p>
              <h2 className="dashboard-panel-title" style={{ marginBottom: 0 }}>Важность услуг</h2>
              <p className="dashboard-caption">
                Изменение важности услуги применяется только к новым записям. Для существующих активных записей используйте кнопку “Применить”.
              </p>
            </div>

            <div className="dashboard-table-wrap">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>Услуга</th>
                    <th>Важность по умолчанию</th>
                    <th>Активные записи</th>
                  </tr>
                </thead>
                <tbody>
                  {categoryPriorities.map((setting) => (
                    <tr key={setting.category}>
                      <td>{categoryLabels[setting.category] || setting.category}</td>
                      <td>
                        <select
                          value={setting.priority}
                          onChange={(event) => changeCategoryPriority(setting.category, event.target.value)}
                          disabled={actionLoading === `category-priority-${setting.category}`}
                          className="dashboard-select"
                        >
                          {priorityOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                        </select>
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => setConfirmAction({
                            type: "apply-category",
                            category: setting.category,
                            priority: setting.priority,
                            title: "Применить важность к активным записям?",
                            text: `Все активные записи по услуге “${categoryLabels[setting.category]}” получат важность “${priorityLabels[setting.priority]}”, срок ответа будет обновлен.`,
                          })}
                          className="dashboard-button dashboard-button-secondary"
                        >
                          Применить
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <section className="dashboard-panel" style={{ marginTop: 20 }}>
          <div className="dashboard-toolbar">
            <div className="dashboard-brand" style={{ gap: 6 }}>
              <p className="dashboard-kicker">История</p>
              <h2 className="dashboard-panel-title" style={{ marginBottom: 0 }}>Завершенные записи</h2>
            </div>
            <div className="dashboard-toolbar-group">
              <input placeholder="Фильтр по email" value={completedEmailFilter} onChange={(e) => setCompletedEmailFilter(e.target.value)} className="dashboard-input dashboard-input-inline" />
              <button type="button" onClick={() => setCompletedEmailFilter("")} className="dashboard-button dashboard-button-soft">Сбросить</button>
              <button
                type="button"
                onClick={() => setConfirmAction({
                  type: "clear-completed",
                  title: "Очистить завершенные записи?",
                  text: "Это действие удалит историю завершенных записей и не может быть отменено без восстановления из резервной копии.",
                })}
                className="dashboard-button dashboard-button-danger"
              >
                Очистить завершенные
              </button>
            </div>
          </div>

          <div className="dashboard-scroll">
            {completed.length === 0 ? (
              <p className="dashboard-empty">Нет завершенных записей.</p>
            ) : (
              completed.map((ticket) => renderCompletedTicket(ticket))
            )}
          </div>
          <PaginationControls page={completedMeta.page} totalPages={completedMeta.totalPages} onChange={(page) => loadCompleted(page, completedEmailFilter)} />
        </section>
      </>
    );
  }

  function renderCompletedTicket(ticket) {
    const expanded = expandedTickets[ticket.id];
    const isLong = ticket.message.length > 100;
    const text = expanded || !isLong ? ticket.message : `${ticket.message.slice(0, 100)}...`;

    return (
      <article key={ticket.id} className="dashboard-ticket">
        <h3 className="dashboard-card-title">{ticket.client_name || ticket.email}</h3>
        <p className="dashboard-text">Телефон: {ticket.phone}</p>
        <p className="dashboard-text">Услуга: {ticket.service_name || "Не указана"}</p>
        <p className="dashboard-text">Сообщение: {text}</p>
        <p className="dashboard-text">Закрыто: {ticket.admin_display_name || ticket.admin_email}</p>
        <div className="dashboard-actions-row">
          {isLong ? (
            <button type="button" onClick={() => setExpandedTickets((prev) => ({ ...prev, [ticket.id]: !prev[ticket.id] }))} className="dashboard-button dashboard-button-soft">
              {expanded ? "Свернуть" : "Показать полностью"}
            </button>
          ) : null}
          <button type="button" onClick={() => restoreTicket(ticket.id)} disabled={actionLoading === `restore-${ticket.id}`} className="dashboard-button dashboard-button-primary">
            {actionLoading === `restore-${ticket.id}` ? "Восстановление..." : "Восстановить"}
          </button>
        </div>
      </article>
    );
  }

  function renderStaff() {
    return (
      <div className="dashboard-top-grid">
        <section className="dashboard-panel">
          <div className="dashboard-row" style={{ alignItems: "center", marginBottom: 14 }}>
            <h2 className="dashboard-panel-title" style={{ marginBottom: 0 }}>Сотрудники</h2>
            <div className="dashboard-actions">
              <button type="button" onClick={() => setShowAddModal(true)} className="dashboard-button dashboard-button-primary">Добавить сотрудника</button>
              <button type="button" onClick={() => setShowDirectorPasswordModal(true)} className="dashboard-button dashboard-button-secondary">Сменить пароль руководителя</button>
            </div>
          </div>

          <div className="dashboard-scroll">
            {admins.length === 0 ? (
              <p className="dashboard-empty">Сотрудники не найдены.</p>
            ) : (
              admins.map((admin) => (
                <article key={admin.id} className="dashboard-card">
                  <h3 className="dashboard-card-title">{getStaffName(admin)}</h3>
                  <p className="dashboard-text">{admin.email}</p>
                  <div className="dashboard-actions-row">
                    <button type="button" onClick={() => { setSelectedEmail(admin.email); setShowChangeModal(true); }} className="dashboard-button dashboard-button-secondary">Сменить пароль</button>
                    <button type="button" onClick={() => { setSelectedEmail(admin.email); setShowDeleteModal(true); }} className="dashboard-button dashboard-button-danger">Удалить</button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>

        <section className="dashboard-panel">
          <h2 className="dashboard-panel-title">Сотрудники онлайн</h2>
          <div className="dashboard-scroll">
            {onlineUsers.length === 0 ? (
              <p className="dashboard-empty">Сейчас нет активных сотрудников.</p>
            ) : (
              onlineUsers.map((user) => (
                <article key={`${user.role}-${user.user_id}`} className="dashboard-card">
                  <h3 className="dashboard-card-title">{getStaffName(user)} <span className="dashboard-inline-label">({user.role})</span></h3>
                  <p className="dashboard-text">{user.email}</p>
                  <p className="dashboard-text">Вход: {formatDate(user.login_at)}</p>
                  <p className="dashboard-text">Последняя активность: {formatDate(user.last_seen_at)}</p>
                  <p className="dashboard-text">Устройств: {user.device_count || 1}</p>
                  <p className="dashboard-text">IP: {Array.isArray(user.ips) && user.ips.length > 0 ? user.ips.join(", ") : "неизвестно"}</p>
                </article>
              ))
            )}
          </div>
        </section>
      </div>
    );
  }

  function renderServices() {
    return (
      <div className="dashboard-stack">
        <section className="dashboard-panel">
          <div className="dashboard-brand" style={{ gap: 6, marginBottom: 18 }}>
            <p className="dashboard-kicker">Публичный каталог</p>
            <h2 className="dashboard-panel-title" style={{ marginBottom: 0 }}>Добавить услугу</h2>
            <p className="dashboard-caption">Активные услуги сразу появляются на главной странице. Цену можно не указывать.</p>
          </div>
          <div className="dashboard-service-form">
            <input
              type="text"
              maxLength={160}
              placeholder="Название услуги"
              value={serviceForm.name}
              onChange={(event) => setServiceForm((current) => ({ ...current, name: event.target.value }))}
              className="dashboard-input"
            />
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Цена, ₽"
              value={serviceForm.price}
              onChange={(event) => setServiceForm((current) => ({ ...current, price: event.target.value }))}
              className="dashboard-input"
            />
            <input
              type="number"
              min="0"
              step="1"
              placeholder="Порядок"
              value={serviceForm.sortOrder}
              onChange={(event) => setServiceForm((current) => ({ ...current, sortOrder: event.target.value }))}
              className="dashboard-input"
            />
            <textarea
              maxLength={2000}
              placeholder="Описание услуги"
              value={serviceForm.description}
              onChange={(event) => setServiceForm((current) => ({ ...current, description: event.target.value }))}
              className="dashboard-input dashboard-textarea dashboard-service-description"
            />
            <button type="button" onClick={addService} disabled={actionLoading === "add-service"} className="dashboard-button dashboard-button-primary">
              {actionLoading === "add-service" ? "Создание..." : "Создать услугу"}
            </button>
          </div>
        </section>

        <section className="dashboard-panel">
          <div className="dashboard-toolbar">
            <div>
              <h2 className="dashboard-panel-title" style={{ marginBottom: 6 }}>Все услуги</h2>
              <p className="dashboard-caption">Отключённые позиции остаются в системе, но скрываются с публичной страницы.</p>
            </div>
            <span className="dashboard-badge dashboard-badge-progress">{services.length} шт.</span>
          </div>

          {services.length === 0 ? (
            <p className="dashboard-empty">Услуги пока не созданы.</p>
          ) : (
            <div className="dashboard-service-list">
              {services.map((service) => (
                <article key={service.id} className={cn("dashboard-card", !service.is_active && "dashboard-service-inactive")}>
                  <div className="dashboard-service-card-grid">
                    <label className="dashboard-field">
                      <span>Название</span>
                      <input
                        type="text"
                        maxLength={160}
                        value={service.name}
                        onChange={(event) => updateServiceDraft(service.id, "name", event.target.value)}
                        className="dashboard-input"
                      />
                    </label>
                    <label className="dashboard-field">
                      <span>Цена, ₽</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Не указана"
                        value={service.price}
                        onChange={(event) => updateServiceDraft(service.id, "price", event.target.value)}
                        className="dashboard-input"
                      />
                    </label>
                    <label className="dashboard-field">
                      <span>Порядок</span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={service.sort_order}
                        onChange={(event) => updateServiceDraft(service.id, "sort_order", event.target.value)}
                        className="dashboard-input"
                      />
                    </label>
                    <label className="dashboard-field dashboard-service-description">
                      <span>Описание</span>
                      <textarea
                        maxLength={2000}
                        value={service.description || ""}
                        onChange={(event) => updateServiceDraft(service.id, "description", event.target.value)}
                        className="dashboard-input dashboard-textarea"
                      />
                    </label>
                  </div>
                  <div className="dashboard-actions-row">
                    <span className={cn("dashboard-badge", service.is_active ? "dashboard-badge-success" : "dashboard-badge-muted")}>
                      {service.is_active ? "Показывается" : "Скрыта"}
                    </span>
                    <button
                      type="button"
                      onClick={() => saveService(service)}
                      disabled={actionLoading === `save-service-${service.id}`}
                      className="dashboard-button dashboard-button-primary"
                    >
                      {actionLoading === `save-service-${service.id}` ? "Сохранение..." : "Сохранить"}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleService(service)}
                      disabled={actionLoading === `toggle-service-${service.id}`}
                      className="dashboard-button dashboard-button-secondary"
                    >
                      {service.is_active ? "Убрать с сайта" : "Показать на сайте"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAction({
                        type: "delete-service",
                        serviceId: service.id,
                        title: "Удалить услугу?",
                        text: `Услуга «${service.name}» будет удалена. Если она уже используется в заявках, система предложит вместо этого отключить её.`,
                      })}
                      className="dashboard-button dashboard-button-danger"
                    >
                      Удалить
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  function renderReviews() {
    const visibleReviews = reviewStatusFilter === "all"
      ? reviews
      : reviews.filter((review) => review.status === reviewStatusFilter);
    const countByStatus = (status) => reviews.filter((review) => review.status === status).length;

    return (
      <section className="dashboard-panel">
        <div className="dashboard-toolbar">
          <div className="dashboard-brand" style={{ gap: 6 }}>
            <p className="dashboard-kicker">Модерация</p>
            <h2 className="dashboard-panel-title" style={{ marginBottom: 0 }}>Отзывы клиентов</h2>
            <p className="dashboard-caption">
              Принятые отзывы появляются на публичной странице. Ссылка на фото может быть добавлена или удалена в любой момент.
            </p>
          </div>
          <button type="button" onClick={loadReviews} className="dashboard-button dashboard-button-soft">Обновить</button>
        </div>

        <div className="dashboard-toolbar-group dashboard-review-filters">
          {[
            { id: "pending", label: "Ожидают", count: countByStatus("pending") },
            { id: "approved", label: "Опубликованы", count: countByStatus("approved") },
            { id: "rejected", label: "Отклонены", count: countByStatus("rejected") },
            { id: "all", label: "Все", count: reviews.length },
          ].map((filter) => (
            <button
              key={filter.id}
              type="button"
              onClick={() => setReviewStatusFilter(filter.id)}
              className={cn(
                "dashboard-button",
                reviewStatusFilter === filter.id ? "dashboard-button-primary" : "dashboard-button-secondary"
              )}
            >
              {filter.label} · {filter.count}
            </button>
          ))}
        </div>

        {visibleReviews.length === 0 ? (
          <p className="dashboard-empty">Отзывов с этим статусом пока нет.</p>
        ) : (
          <div className="dashboard-review-list">
            {visibleReviews.map((review) => {
              const badgeClass = review.status === "approved"
                ? "dashboard-badge-success"
                : review.status === "rejected"
                  ? "dashboard-badge-failed"
                  : "dashboard-badge-warning";

              return (
                <article key={review.id} className="dashboard-card dashboard-review-card">
                  <div className="dashboard-card-header">
                    <div>
                      <h3 className="dashboard-card-title">{review.author_name}</h3>
                      <p className="dashboard-text">{review.service_name || "Услуга не указана"}</p>
                      <p className="dashboard-text">{formatDate(review.created_at)}</p>
                    </div>
                    <span className={cn("dashboard-badge", badgeClass)}>
                      {reviewStatusLabels[review.status] || review.status}
                    </span>
                  </div>

                  <p className="dashboard-review-text">{review.text}</p>

                  {review.photo_url ? (
                    <img
                      key={review.photo_url}
                      src={review.photo_url}
                      alt={`Фото к отзыву ${review.author_name}`}
                      className="dashboard-review-photo"
                      onError={(event) => {
                        event.currentTarget.hidden = true;
                      }}
                    />
                  ) : null}

                  <label className="dashboard-field">
                    <span>URL фотографии</span>
                    <input
                      type="url"
                      placeholder="https://example.com/photo.jpg"
                      value={review.photo_url}
                      onChange={(event) => updateReviewDraft(review.id, "photo_url", event.target.value)}
                      className="dashboard-input"
                    />
                  </label>

                  <div className="dashboard-actions-row">
                    <button
                      type="button"
                      onClick={() => moderateReview(review.id, "approved")}
                      disabled={actionLoading === `review-status-${review.id}`}
                      className="dashboard-button dashboard-button-primary"
                    >
                      Принять
                    </button>
                    <button
                      type="button"
                      onClick={() => moderateReview(review.id, "rejected")}
                      disabled={actionLoading === `review-status-${review.id}`}
                      className="dashboard-button dashboard-button-danger"
                    >
                      Отклонить
                    </button>
                    <button
                      type="button"
                      onClick={() => saveReviewPhoto(review)}
                      disabled={actionLoading === `review-photo-${review.id}`}
                      className="dashboard-button dashboard-button-secondary"
                    >
                      Сохранить фото
                    </button>
                    <button
                      type="button"
                      onClick={() => clearReviewPhoto(review)}
                      disabled={!review.photo_url || actionLoading === `review-photo-${review.id}`}
                      className="dashboard-button dashboard-button-soft"
                    >
                      Убрать фото
                    </button>
                  </div>

                  {review.moderator_display_name ? (
                    <p className="dashboard-caption">
                      Модератор: {review.moderator_display_name}
                      {review.moderated_at ? ` · ${formatDate(review.moderated_at)}` : ""}
                    </p>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  function renderBackups() {
    const autoStatus = backupSettings.enabled
      ? `Включено, каждые ${backupSettings.intervalMinutes} мин`
      : "Отключено";

    return (
      <section className="dashboard-panel">
        <div className="dashboard-toolbar">
          <div className="dashboard-brand" style={{ gap: 6 }}>
            <p className="dashboard-kicker">Резервное копирование</p>
            <h2 className="dashboard-panel-title" style={{ marginBottom: 0 }}>Резервные копии</h2>
            <p className="dashboard-caption">
              Копия сохраняет записи клиентов, историю, услуги, отзывы, сотрудников, руководителя, журнал действий и настройки важности. Текущие входы пользователей не сохраняются.
            </p>
          </div>
          <div className="dashboard-toolbar-group">
            <button type="button" onClick={createBackup} disabled={actionLoading === "create-backup"} className="dashboard-button dashboard-button-primary">
              {actionLoading === "create-backup" ? "Создание..." : "Создать копию"}
            </button>
            <button type="button" onClick={() => backupFileInputRef.current?.click()} disabled={actionLoading === "upload-backup"} className="dashboard-button dashboard-button-secondary">
              {actionLoading === "upload-backup" ? "Загрузка..." : "Загрузить копию"}
            </button>
            <input ref={backupFileInputRef} type="file" accept="application/json,.json" onChange={uploadBackupFile} style={{ display: "none" }} />
          </div>
        </div>

        <div className="dashboard-toolbar" style={{ marginTop: 14 }}>
          <label className="dashboard-row" style={{ gap: 10 }}>
            <input
              type="checkbox"
              checked={backupSettings.enabled}
              onChange={(event) => {
                const nextSettings = { ...backupSettings, enabled: event.target.checked };
                setBackupSettings(nextSettings);
                saveBackupSettings(nextSettings);
              }}
              disabled={actionLoading === "backup-settings"}
            />
            <span className="dashboard-text">Автоматически создавать резервные копии</span>
          </label>
          <div className="dashboard-toolbar-group">
            <span className="dashboard-badge dashboard-badge-progress">{autoStatus}</span>
            <input
              type="number"
              min="5"
              max="10080"
              value={backupSettings.intervalMinutes}
              onChange={(event) => setBackupSettings((prev) => ({ ...prev, intervalMinutes: event.target.value }))}
              className="dashboard-input dashboard-input-inline"
            />
            <button type="button" onClick={() => saveBackupSettings(backupSettings)} disabled={actionLoading === "backup-settings"} className="dashboard-button dashboard-button-soft">
              Сохранить интервал, мин
            </button>
          </div>
        </div>

        <div className="dashboard-table-wrap">
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Файл</th>
                <th>Дата</th>
                <th>Размер</th>
                <th>Тип</th>
                <th>Действия</th>
              </tr>
            </thead>
            <tbody>
              {backups.length === 0 ? (
                <tr><td colSpan="5">Резервные копии пока не созданы.</td></tr>
              ) : (
                backups.map((backup) => (
                  <tr key={backup.fileName}>
                    <td>{backup.fileName}</td>
                    <td>{formatDate(backup.updatedAt || backup.createdAt)}</td>
                    <td>{formatBytes(backup.sizeBytes)}</td>
                    <td>{backup.automatic ? "Авто" : "Ручной"}</td>
                    <td>
                      <div className="dashboard-actions-row">
                        <button type="button" onClick={() => downloadBackup(backup.fileName)} className="dashboard-button dashboard-button-secondary">Скачать</button>
                        <button
                          type="button"
                          onClick={() => setConfirmAction({
                            type: "restore-backup",
                            fileName: backup.fileName,
                            title: "Восстановить данные из копии?",
                            text: "Текущие записи, история, услуги, отзывы, сотрудники, журнал действий и настройки важности будут заменены данными из выбранного файла. Для продолжения введите пароль руководителя.",
                          })}
                          className="dashboard-button dashboard-button-primary"
                        >
                          Восстановить
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmAction({
                            type: "delete-backup",
                            fileName: backup.fileName,
                            title: "Удалить резервную копию?",
                            text: `Файл ${backup.fileName} будет удален без возможности восстановления.`,
                          })}
                          disabled={actionLoading === `delete-backup-${backup.fileName}`}
                          className="dashboard-button dashboard-button-danger"
                        >
                          Удалить
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  function renderAudit() {
    return (
      <section className="dashboard-panel">
        <div className="dashboard-toolbar">
          <div className="dashboard-brand" style={{ gap: 6 }}>
            <p className="dashboard-kicker">Активность</p>
            <h2 className="dashboard-panel-title" style={{ marginBottom: 0 }}>Журнал действий</h2>
            <p className="dashboard-caption">Фильтры помогают быстро проверить действия сотрудников и системные операции.</p>
          </div>
          <div className="dashboard-toolbar-group">
            <input placeholder="Email участника" value={auditEmailFilter} onChange={(e) => setAuditEmailFilter(e.target.value)} className="dashboard-input dashboard-input-inline" />
            <select value={auditStatusFilter} onChange={(e) => setAuditStatusFilter(e.target.value)} className="dashboard-select dashboard-select-inline">
              <option value="">Все статусы</option>
              <option value="success">success</option>
              <option value="failed">failed</option>
            </select>
            <button type="button" onClick={() => { setAuditEmailFilter(""); setAuditStatusFilter(""); }} className="dashboard-button dashboard-button-soft">Сбросить фильтры</button>
          </div>
        </div>

        <div className="dashboard-scroll">
          {auditLogs.length === 0 ? (
            <p className="dashboard-empty">Журнал пока пуст.</p>
          ) : (
            auditLogs.map((log) => (
              <article key={log.id} className="dashboard-log">
                <div className="dashboard-card-header">
                  <h3 className="dashboard-card-title">{log.event_type}</h3>
                  <span className={cn("dashboard-badge", log.status === "success" ? "dashboard-badge-success" : "dashboard-badge-failed")}>{log.status}</span>
                </div>
                <p className="dashboard-text">{log.message}</p>
                <p className="dashboard-text">{log.actor_email || "system"} {log.actor_role ? `(${log.actor_role})` : ""}</p>
                <p className="dashboard-text">{formatDate(log.created_at)}</p>
              </article>
            ))
          )}
        </div>
        <PaginationControls page={auditMeta.page} totalPages={auditMeta.totalPages} onChange={(page) => loadAuditLogs(page, auditEmailFilter, auditStatusFilter)} />
      </section>
    );
  }

  function renderActiveTab() {
    if (activeTab === "tickets") return renderTickets();
    if (activeTab === "services") return renderServices();
    if (activeTab === "reviews") return renderReviews();
    if (activeTab === "staff") return renderStaff();
    if (activeTab === "backups") return renderBackups();
    if (activeTab === "audit") return renderAudit();
    return renderOverview();
  }

  function confirmCurrentAction() {
    if (!confirmAction) {
      return;
    }

    if (confirmAction.type === "clear-completed") {
      clearCompletedTickets();
    } else if (confirmAction.type === "delete-backup") {
      removeBackup(confirmAction.fileName);
    } else if (confirmAction.type === "restore-backup") {
      restoreBackup(confirmAction.fileName);
    } else if (confirmAction.type === "apply-category") {
      applyCategoryPriority(confirmAction.category, confirmAction.priority);
    } else if (confirmAction.type === "delete-service") {
      removeService(confirmAction.serviceId);
    }
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-shell">
        <header className="dashboard-header">
          <div className="dashboard-brand">
            <p className="dashboard-kicker">Панель руководителя</p>
            <h1 className="dashboard-title">Управление салоном</h1>
            <p className="dashboard-subtitle">Записи клиентов, сроки ответа, сотрудники, резервные копии, журнал действий и отчеты собраны в отдельных рабочих вкладках.</p>
          </div>
          <div className="dashboard-actions">
            <button type="button" onClick={refreshDashboard} className="dashboard-button dashboard-button-soft">Обновить данные</button>
            <button type="button" onClick={logoutDirector} className="dashboard-button dashboard-button-danger">Выйти</button>
          </div>
        </header>

        <div className="dashboard-toolbar-group" style={{ marginBottom: 20 }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn("dashboard-button", activeTab === tab.id ? "dashboard-button-primary" : "dashboard-button-secondary")}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error ? <p className="dashboard-error">{error}</p> : null}
        {notice ? <p className="dashboard-notice">{notice}</p> : null}

        {renderActiveTab()}

        {showAddModal ? (
          <Modal title="Добавить сотрудника" text="Создайте учетную запись администратора или мастера салона.">
            <input type="email" placeholder="Email" value={newAdminEmail} onChange={(e) => setNewAdminEmail(e.target.value)} disabled={actionLoading === "add-admin"} className="dashboard-input" />
            <div style={{ height: 10 }} />
            <input type="text" maxLength={120} placeholder="Никнейм" value={newAdminNickname} onChange={(e) => setNewAdminNickname(e.target.value)} disabled={actionLoading === "add-admin"} className="dashboard-input" />
            <div style={{ height: 10 }} />
            <input type="password" placeholder="Пароль" value={newAdminPassword} onChange={(e) => setNewAdminPassword(e.target.value)} disabled={actionLoading === "add-admin"} className="dashboard-input" />
            <div className="dashboard-modal-actions">
              <button type="button" onClick={addAdmin} disabled={actionLoading === "add-admin"} className="dashboard-button dashboard-button-primary">
                {actionLoading === "add-admin" ? "Создание..." : "Создать"}
              </button>
              <button type="button" onClick={() => setShowAddModal(false)} disabled={actionLoading === "add-admin"} className="dashboard-button dashboard-button-secondary">Отмена</button>
            </div>
          </Modal>
        ) : null}

        {showChangeModal ? (
          <Modal title="Изменить пароль сотрудника" text={selectedEmail}>
            <input type="password" placeholder="Новый пароль" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} disabled={actionLoading === "change-admin-password"} className="dashboard-input" />
            <div className="dashboard-modal-actions">
              <button type="button" onClick={changePassword} disabled={actionLoading === "change-admin-password"} className="dashboard-button dashboard-button-primary">
                {actionLoading === "change-admin-password" ? "Сохранение..." : "Сохранить"}
              </button>
              <button type="button" onClick={() => setShowChangeModal(false)} disabled={actionLoading === "change-admin-password"} className="dashboard-button dashboard-button-secondary">Отмена</button>
            </div>
          </Modal>
        ) : null}

        {showDeleteModal ? (
          <Modal title="Удалить сотрудника" text={selectedEmail}>
            <div className="dashboard-modal-actions">
              <button type="button" onClick={deleteAdmin} disabled={actionLoading === "delete-admin"} className="dashboard-button dashboard-button-danger">
                {actionLoading === "delete-admin" ? "Удаление..." : "Удалить"}
              </button>
              <button type="button" onClick={() => setShowDeleteModal(false)} disabled={actionLoading === "delete-admin"} className="dashboard-button dashboard-button-secondary">Отмена</button>
            </div>
          </Modal>
        ) : null}

        {showDirectorPasswordModal ? (
          <Modal title="Сменить пароль руководителя">
            <input type="password" placeholder="Новый пароль руководителя" value={directorNewPassword} onChange={(e) => setDirectorNewPassword(e.target.value)} disabled={actionLoading === "change-director-password"} className="dashboard-input" />
            <div className="dashboard-modal-actions">
              <button type="button" onClick={changeDirectorPassword} disabled={actionLoading === "change-director-password"} className="dashboard-button dashboard-button-primary">
                {actionLoading === "change-director-password" ? "Сохранение..." : "Сохранить"}
              </button>
              <button type="button" onClick={() => setShowDirectorPasswordModal(false)} disabled={actionLoading === "change-director-password"} className="dashboard-button dashboard-button-secondary">Отмена</button>
            </div>
          </Modal>
        ) : null}

        {confirmAction ? (
          <ConfirmModal
            title={confirmAction.title}
            text={confirmAction.text}
            confirmText="Подтвердить"
            loading={Boolean(actionLoading)}
            onConfirm={confirmCurrentAction}
            onCancel={() => {
              setRestorePassword("");
              setConfirmAction(null);
            }}
          >
            {confirmAction.type === "restore-backup" ? (
              <input
                type="password"
                placeholder="Пароль руководителя"
                value={restorePassword}
                onChange={(event) => setRestorePassword(event.target.value)}
                disabled={Boolean(actionLoading)}
                className="dashboard-input"
              />
            ) : null}
          </ConfirmModal>
        ) : null}
      </div>
    </div>
  );
}
