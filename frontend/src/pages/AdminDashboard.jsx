import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { apiFetch } from "../lib/api";
import { validateLoginForm } from "../utils/validation";
import "./Dashboard.css";

const tabs = [
  { id: "tickets", label: "Тикет" },
  { id: "orders", label: "Заказ" },
  { id: "closed", label: "Закрытые" },
];

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : "-";
}

function formatPrice(value) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  return `${Number(value).toLocaleString("ru-RU")} ₽`;
}

function getErrorMessage(error) {
  const validationError = error?.data?.errors?.[0]?.message;
  return validationError || error?.message || "Не удалось выполнить запрос";
}

function getEmployeeName(user) {
  return user?.nickname || user?.email || "-";
}

function OrderForm({ ticket, loading, onSubmit }) {
  const [appointmentAt, setAppointmentAt] = useState(ticket.appointment_at ? ticket.appointment_at.slice(0, 16) : "");
  const [price, setPrice] = useState(ticket.price || "");
  const [adminNote, setAdminNote] = useState(ticket.admin_note || "");

  return (
    <form
      className="dashboard-order-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(ticket.id, { appointmentAt, price: price === "" ? null : Number(price), adminNote });
      }}
    >
      <input
        type="datetime-local"
        value={appointmentAt}
        onChange={(e) => setAppointmentAt(e.target.value)}
        disabled={loading}
        className="dashboard-input"
      />
      <input
        type="number"
        min="0"
        step="100"
        placeholder="Цена"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
        disabled={loading}
        className="dashboard-input"
      />
      <input
        type="text"
        maxLength={1000}
        placeholder="Комментарий администратора"
        value={adminNote}
        onChange={(e) => setAdminNote(e.target.value)}
        disabled={loading}
        className="dashboard-input"
      />
      <button type="submit" disabled={loading} className="dashboard-button dashboard-button-primary">
        {loading ? "Сохранение..." : "Добавить в заказ"}
      </button>
    </form>
  );
}

function TicketCard({
  ticket,
  variant = "ticket",
  actionLoading,
  onCopyPhone,
  onView,
  onDelete,
  onClose,
  onOrder,
}) {
  const isLoading = (prefix) => actionLoading === `${prefix}-${ticket.id}`;
  const badgeLabel = variant === "closed" ? "Закрыто" : ticket.viewed_at ? "Просмотрено" : "Новая";
  const badgeClass = variant === "closed" || ticket.viewed_at ? "dashboard-badge-success" : "dashboard-badge-muted";

  return (
    <article className="dashboard-ticket">
      <div className="dashboard-ticket-header">
        <div>
          <h3 className="dashboard-card-title">Заявка #{ticket.id}</h3>
          <p className="dashboard-text">
            <span className="dashboard-inline-label">Имя:</span> {ticket.client_name || "Клиент"}
          </p>
          <p className="dashboard-text">
            <span className="dashboard-inline-label">Телефон:</span> {ticket.phone}
          </p>
          <p className="dashboard-text">
            <span className="dashboard-inline-label">Создана:</span> {formatDate(ticket.created_at)}
          </p>
        </div>
        <span className={`dashboard-badge ${badgeClass}`}>{badgeLabel}</span>
      </div>

      <p className="dashboard-text">
        <span className="dashboard-inline-label">Услуга:</span> {ticket.service_name || "Не указана"}
        {ticket.category ? (
          <span className="dashboard-muted"> · {ticket.category}</span>
        ) : null}
      </p>

      {variant !== "ticket" ? (
        <div className="dashboard-meta-grid">
          <span className="dashboard-meta-pill">Время: {formatDate(ticket.appointment_at)}</span>
          <span className="dashboard-meta-pill">Цена: {formatPrice(ticket.price)}</span>
          {ticket.admin_display_name ? <span className="dashboard-meta-pill">Админ: {ticket.admin_display_name}</span> : null}
        </div>
      ) : null}

      {ticket.admin_note ? (
        <p className="dashboard-text">
          <span className="dashboard-inline-label">Комментарий:</span> {ticket.admin_note}
        </p>
      ) : null}

      {variant === "ticket" ? (
        <OrderForm ticket={ticket} loading={isLoading("order")} onSubmit={onOrder} />
      ) : null}

      <div className="dashboard-actions-row">
        <button type="button" onClick={() => onCopyPhone(ticket.phone)} className="dashboard-button dashboard-button-soft">
          Скопировать номер
        </button>

        {variant === "ticket" ? (
          <>
            <button
              type="button"
              onClick={() => onView(ticket.id)}
              disabled={isLoading("view")}
              className="dashboard-button dashboard-button-secondary"
            >
              {isLoading("view") ? "Отметка..." : "Просмотрено"}
            </button>
            <button
              type="button"
              onClick={() => onClose(ticket.id)}
              disabled={isLoading("close")}
              className="dashboard-button dashboard-button-secondary"
            >
              {isLoading("close") ? "Перенос..." : "Добавить в закрытые"}
            </button>
            <button
              type="button"
              onClick={() => onDelete(ticket.id)}
              disabled={isLoading("delete")}
              className="dashboard-button dashboard-button-danger"
            >
              {isLoading("delete") ? "Удаление..." : "Удалить"}
            </button>
          </>
        ) : null}

        {variant === "order" ? (
          <button
            type="button"
            onClick={() => onClose(ticket.id)}
            disabled={isLoading("close")}
            className="dashboard-button dashboard-button-danger"
          >
            {isLoading("close") ? "Закрытие..." : "Закрыть"}
          </button>
        ) : null}
      </div>
    </article>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user, logout, refreshAuth } = useAuth();
  const [activeTab, setActiveTab] = useState("tickets");
  const [tickets, setTickets] = useState([]);
  const [orders, setOrders] = useState([]);
  const [closed, setClosed] = useState([]);
  const [onlineEmployees, setOnlineEmployees] = useState(1);
  const [showDirectorModal, setShowDirectorModal] = useState(false);
  const [directorEmail, setDirectorEmail] = useState("");
  const [directorPassword, setDirectorPassword] = useState("");
  const [directorError, setDirectorError] = useState("");
  const [actionLoading, setActionLoading] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    void refreshAdminView();
  }, []);

  async function loadTickets() {
    const data = await apiFetch("/api/tickets/all?page=1&pageSize=100&status=active");
    setTickets(data.items || []);
  }

  async function loadOrders() {
    const data = await apiFetch("/api/tickets/all?page=1&pageSize=100&status=in_progress");
    setOrders(data.items || []);
  }

  async function loadClosed() {
    const data = await apiFetch("/api/tickets/completed?page=1&pageSize=100");
    setClosed(data.items || []);
  }

  async function loadOnlineSummary() {
    const data = await apiFetch("/api/auth/online-summary");
    setOnlineEmployees(data.onlineEmployees || 0);
  }

  async function refreshAdminView() {
    await Promise.all([loadTickets(), loadOrders(), loadClosed(), loadOnlineSummary()]);
  }

  async function runAction(key, action) {
    setActionLoading(key);
    setNotice("");
    try {
      await action();
      await refreshAdminView();
    } catch (error) {
      setNotice(getErrorMessage(error));
    } finally {
      setActionLoading("");
    }
  }

  async function copyPhone(phone) {
    await navigator.clipboard.writeText(phone);
    setNotice("Номер скопирован.");
  }

  async function markViewed(id) {
    await runAction(`view-${id}`, () => apiFetch(`/api/tickets/view/${id}`, { method: "POST", body: {} }));
  }

  async function deleteTicket(id) {
    await runAction(`delete-${id}`, () => apiFetch(`/api/tickets/${id}`, { method: "DELETE" }));
  }

  async function closeTicket(id) {
    await runAction(`close-${id}`, () => apiFetch(`/api/tickets/close/${id}`, { method: "POST", body: {} }));
  }

  async function moveToOrder(id, details) {
    await runAction(`order-${id}`, () => apiFetch(`/api/tickets/order/${id}`, { method: "POST", body: details }));
    setActiveTab("orders");
  }

  async function handleDirectorLogin() {
    setDirectorError("");
    const validationError = validateLoginForm({ email: directorEmail, password: directorPassword });

    if (validationError) {
      setDirectorError(validationError);
      return;
    }

    try {
      setActionLoading("director-login");
      await apiFetch("/api/auth/login/director", {
        method: "POST",
        body: { email: directorEmail.trim(), password: directorPassword },
        skipRefresh: true,
      });
      await refreshAuth();
      setShowDirectorModal(false);
      navigate("/director-dashboard");
    } catch (error) {
      setDirectorError(getErrorMessage(error));
    } finally {
      setActionLoading("");
    }
  }

  async function handleLogout() {
    await logout();
    navigate("/admin-login");
  }

  const currentItems = activeTab === "tickets" ? tickets : activeTab === "orders" ? orders : closed;
  const emptyText = activeTab === "tickets" ? "Новых заявок пока нет." : activeTab === "orders" ? "Заказов пока нет." : "Закрытых заявок пока нет.";

  return (
    <div className="dashboard-page">
      <div className="dashboard-shell">
        <header className="dashboard-header">
          <div className="dashboard-brand">
            <p className="dashboard-kicker">Кабинет салона</p>
            <h1 className="dashboard-title">Панель администратора</h1>
            <p className="dashboard-subtitle">
              Заявки проходят три этапа: новый тикет, оформленный заказ и закрытая запись со всей информацией.
            </p>
          </div>
          <div className="dashboard-actions">
            <button type="button" onClick={refreshAdminView} className="dashboard-button dashboard-button-soft">
              Обновить данные
            </button>
            <button type="button" onClick={() => navigate("/knowledge")} className="dashboard-button dashboard-button-secondary">
              Услуги
            </button>
            <button type="button" onClick={() => setShowDirectorModal(true)} className="dashboard-button dashboard-button-secondary">
              Войти как руководитель
            </button>
            <button type="button" onClick={handleLogout} className="dashboard-button dashboard-button-danger">
              Выйти
            </button>
          </div>
        </header>

        <section className="dashboard-stats-grid">
          <article className="dashboard-stat dashboard-stat-compact">
            <span className="dashboard-stat-label">Сотрудников в сети</span>
            <span className="dashboard-stat-value dashboard-stat-value-small">{onlineEmployees}</span>
          </article>
          <article className="dashboard-stat dashboard-stat-compact">
            <span className="dashboard-stat-label">Текущий раздел</span>
            <span className="dashboard-stat-value dashboard-stat-value-small">
              {tabs.find((tab) => tab.id === activeTab)?.label || "Тикет"}
            </span>
          </article>
          <article className="dashboard-stat dashboard-stat-compact">
            <span className="dashboard-stat-label">Сотрудник</span>
            <span className="dashboard-stat-value dashboard-stat-value-small">{getEmployeeName(user)}</span>
          </article>
        </section>

        <main className="dashboard-panel" style={{ marginTop: 20 }}>
          <div className="dashboard-toolbar">
            <div className="dashboard-tabs" role="tablist" aria-label="Разделы заявок">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`dashboard-tab ${activeTab === tab.id ? "dashboard-tab-active" : ""}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <span className="dashboard-muted">Сотрудник: {getEmployeeName(user)}</span>
          </div>

          {notice ? <p className="dashboard-notice">{notice}</p> : null}

          <div className="dashboard-scroll">
            {currentItems.length === 0 ? (
              <p className="dashboard-empty">{emptyText}</p>
            ) : (
              currentItems.map((ticket) => (
                <TicketCard
                  key={ticket.id}
                  ticket={ticket}
                  variant={activeTab === "orders" ? "order" : activeTab === "closed" ? "closed" : "ticket"}
                  actionLoading={actionLoading}
                  onCopyPhone={copyPhone}
                  onView={markViewed}
                  onDelete={deleteTicket}
                  onClose={closeTicket}
                  onOrder={moveToOrder}
                />
              ))
            )}
          </div>
        </main>

        {showDirectorModal ? (
          <div className="dashboard-modal-backdrop">
            <div className="dashboard-modal">
              <h3 className="dashboard-modal-title">Вход руководителя</h3>
              <p className="dashboard-modal-text">Используйте учетные данные руководителя, чтобы перейти к общей панели салона.</p>
              <input
                type="email"
                placeholder="Email руководителя"
                value={directorEmail}
                onChange={(e) => setDirectorEmail(e.target.value)}
                disabled={actionLoading === "director-login"}
                className="dashboard-input"
              />
              <div style={{ height: 10 }} />
              <input
                type="password"
                placeholder="Пароль руководителя"
                value={directorPassword}
                onChange={(e) => setDirectorPassword(e.target.value)}
                disabled={actionLoading === "director-login"}
                className="dashboard-input"
              />
              {directorError ? (
                <p className="dashboard-error" style={{ marginTop: 14, marginBottom: 0 }}>
                  {directorError}
                </p>
              ) : null}
              <div className="dashboard-modal-actions">
                <button
                  type="button"
                  onClick={handleDirectorLogin}
                  disabled={actionLoading === "director-login"}
                  className="dashboard-button dashboard-button-primary"
                >
                  {actionLoading === "director-login" ? "Выполняется вход..." : "Войти"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowDirectorModal(false)}
                  disabled={actionLoading === "director-login"}
                  className="dashboard-button dashboard-button-secondary"
                >
                  Отмена
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
