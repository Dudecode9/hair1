import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PublicFooter from "../components/PublicFooter";
import { apiFetch } from "../lib/api";
import { validateTicketForm } from "../utils/validation";
import "./HomePage.css";

const consentMessage = "Пожалуйста, подтвердите согласие на обработку персональных данных.";

function getErrorMessage(error) {
  const validationError = error?.data?.errors?.[0]?.message;
  return validationError || error?.message || "Не удалось отправить заявку";
}

function formatServicePrice(price) {
  return price === null || price === undefined
    ? "цена по консультации"
    : `${Number(price).toLocaleString("ru-RU")} ₽`;
}

export default function UserPage() {
  const [clientName, setClientName] = useState("");
  const [phone, setPhone] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [services, setServices] = useState([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [consentError, setConsentError] = useState("");
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let isCurrent = true;

    apiFetch("/api/services", { skipRefresh: true })
      .then((data) => {
        if (isCurrent) {
          setServices(data.services || []);
          setServicesError("");
        }
      })
      .catch(() => {
        if (isCurrent) {
          setServicesError("Не удалось загрузить список услуг. Попробуйте обновить страницу.");
        }
      })
      .finally(() => {
        if (isCurrent) {
          setServicesLoading(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  function showConsentError() {
    if (!consentAccepted) {
      setConsentError(consentMessage);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSuccess("");
    setError("");
    setConsentError("");

    if (!consentAccepted) {
      setConsentError(consentMessage);
      return;
    }

    const validationError = validateTicketForm({ clientName, phone, serviceId });
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setSubmitting(true);
      await apiFetch("/api/tickets/submit", {
        method: "POST",
        body: {
          clientName: clientName.trim(),
          phone: phone.trim(),
          serviceId: Number(serviceId),
          message: "Клиент оставил номер телефона для записи в салон.",
        },
        skipRefresh: true,
      });
      setSuccess("Заявка отправлена. Администратор салона свяжется с вами для подтверждения.");
      setClientName("");
      setPhone("");
      setServiceId("");
      setConsentAccepted(false);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  const formUnavailable = servicesLoading || Boolean(servicesError) || services.length === 0;

  return (
    <div className="public-page">
      <div className="public-layout">
        <div className="public-topbar">
          <Link to="/" className="public-back-link">
            ← Вернуться на главную
          </Link>
          <div className="header-note">Форма записи в салон</div>
        </div>

        <section className="public-panel">
          <div className="public-panel-grid">
            <aside className="public-aside">
              <div className="public-aside-content">
                <span className="eyebrow">Новая запись</span>
                <h1>Выберите услугу и оставьте номер</h1>
                <p>Администратор увидит выбранную услугу и свяжется с вами, чтобы уточнить время и детали визита.</p>
              </div>
            </aside>

            <div className="public-content">
              <h2>Записаться в салон</h2>
              <p>Укажите услугу, имя и номер телефона. Остальные детали администратор уточнит при обработке заявки.</p>

              <form onSubmit={handleSubmit} className="public-form">
                <div className="form-row">
                  <label htmlFor="ticket-service">Услуга</label>
                  <select
                    id="ticket-service"
                    value={serviceId}
                    onChange={(event) => {
                      setServiceId(event.target.value);
                      setError("");
                    }}
                    disabled={submitting || formUnavailable}
                    className="form-input"
                  >
                    <option value="">
                      {servicesLoading
                        ? "Загрузка услуг…"
                        : services.length === 0
                          ? "Доступных услуг пока нет"
                          : "Выберите услугу"}
                    </option>
                    {services.map((service) => (
                      <option key={service.id} value={service.id}>
                        {service.name} — {formatServicePrice(service.price)}
                      </option>
                    ))}
                  </select>
                  {servicesError ? <div className="form-message error">{servicesError}</div> : null}
                </div>

                <div className="form-row">
                  <label htmlFor="ticket-name">Имя</label>
                  <input
                    id="ticket-name"
                    type="text"
                    maxLength={120}
                    placeholder="Как к вам обращаться"
                    value={clientName}
                    onChange={(event) => setClientName(event.target.value)}
                    disabled={submitting}
                    className="form-input"
                  />
                </div>

                <div className="form-row">
                  <label htmlFor="ticket-phone">Телефон</label>
                  <input
                    id="ticket-phone"
                    type="tel"
                    maxLength={30}
                    placeholder="+7 (999) 123-45-67"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    disabled={submitting}
                    className="form-input"
                  />
                </div>

                <div className="consent-row">
                  <input
                    id="ticket-consent"
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(event) => {
                      setConsentAccepted(event.target.checked);
                      if (event.target.checked) {
                        setConsentError("");
                      }
                    }}
                    disabled={submitting}
                  />
                  <span>
                    <label htmlFor="ticket-consent">
                      Я согласен(на) на обработку персональных данных и ознакомлен(а) с
                    </label>{" "}
                    <Link to="/privacy">Политикой конфиденциальности</Link>
                  </span>
                </div>

                {consentError ? <div className="consent-error">{consentError}</div> : null}
                {success ? <div className="form-message success">{success}</div> : null}
                {error ? <div className="form-message error">{error}</div> : null}

                <div className="form-actions">
                  <span className="submit-consent-guard" onPointerDown={showConsentError}>
                    <button
                      type="submit"
                      disabled={submitting || !consentAccepted || formUnavailable}
                      className="primary-button"
                    >
                      {submitting ? "Отправка..." : "Отправить заявку"}
                    </button>
                  </span>
                  <button type="button" onClick={() => navigate("/")} disabled={submitting} className="secondary-button">
                    Назад
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>

        <PublicFooter />
      </div>
    </div>
  );
}
