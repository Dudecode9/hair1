import { useState } from "react";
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

export default function UserPage() {
  const [clientName, setClientName] = useState("");
  const [phone, setPhone] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [consentError, setConsentError] = useState("");
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  function showConsentError() {
    if (!consentAccepted) {
      setConsentError(consentMessage);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSuccess("");
    setError("");
    setConsentError("");

    if (!consentAccepted) {
      setConsentError(consentMessage);
      return;
    }

    const validationError = validateTicketForm({ clientName, phone });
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
          category: "access",
          message: "Клиент оставил номер телефона для записи в салон.",
        },
        skipRefresh: true,
      });
      setSuccess("Заявка на запись отправлена. Администратор салона свяжется с клиентом для подтверждения.");
      setClientName("");
      setPhone("");
      setConsentAccepted(false);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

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
                <h1>Оставьте номер телефона</h1>
                <p>
                  Администратор салона увидит заявку и свяжется с клиентом,
                  чтобы уточнить услугу, время и стоимость.
                </p>
              </div>
            </aside>

            <div className="public-content">
              <h2>Записаться в салон</h2>
              <p>Укажите имя и номер телефона. Остальные детали администратор заполнит при обработке заявки.</p>

              <form onSubmit={handleSubmit} className="public-form">
                <div className="form-row">
                  <label htmlFor="ticket-name">Имя</label>
                  <input
                    id="ticket-name"
                    type="text"
                    maxLength={120}
                    placeholder="Как к вам обращаться"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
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
                    onChange={(e) => setPhone(e.target.value)}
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
                    <button type="submit" disabled={submitting || !consentAccepted} className="primary-button">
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
