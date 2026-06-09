import { Link } from "react-router-dom";
import PublicFooter from "../components/PublicFooter";
import "./HomePage.css";

// TODO: замените placeholders на реальные реквизиты ИП или ООО перед коммерческим запуском.
const requisites = [
  { label: "Название организации / ИП", value: "ИП «Название салона»" },
  { label: "ИНН", value: "000000000000" },
  { label: "ОГРН / ОГРНИП", value: "000000000000000" },
  { label: "Адрес", value: "Адрес салона будет добавлен после подтверждения реквизитов" },
  { label: "Телефон", value: "+7 (000) 000-00-00" },
  { label: "Email", value: "hello@pahannurik.space" },
];

export default function Requisites() {
  return (
    <div className="public-page">
      <div className="public-layout">
        <div className="public-topbar">
          <Link to="/" className="public-back-link">
            ← Вернуться на главную
          </Link>
          <div className="header-note">Официальная информация</div>
        </div>

        <section className="legal-hero">
          <span className="eyebrow">Доверие и прозрачность</span>
          <h1>Реквизиты</h1>
          <p>
            Здесь размещаются данные организации или индивидуального предпринимателя,
            который оказывает услуги салона и обрабатывает заявки клиентов.
          </p>
        </section>

        <section className="requisites-card">
          <div className="requisites-card-header">
            <h2>Данные салона</h2>
            <p>Перед реальным запуском замените значения на актуальные юридические реквизиты.</p>
          </div>
          <dl className="requisites-list">
            {requisites.map((item) => (
              <div key={item.label} className="requisites-row">
                <dt>{item.label}</dt>
                <dd>{item.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <PublicFooter />
      </div>
    </div>
  );
}
