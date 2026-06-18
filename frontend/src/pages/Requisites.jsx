import { Link } from "react-router-dom";
import PublicFooter from "../components/PublicFooter";
import "./HomePage.css";

const requisites = [
  { label: "Название салона", value: "Восточные красоты" },
  { label: "Юридическое лицо / ИП", value: "ИП «Название будет добавлено»" },
  { label: "ИНН", value: "000000000000" },
  { label: "ОГРН / ОГРНИП", value: "000000000000000" },
  { label: "Адрес", value: "микрорайон Высокие Жаворонки, 6, деревня Малые Вязёмы" },
  { label: "Телефон", value: "+7 (999) 999-99-99" },
  { label: "Email", value: "example@mail.ru" },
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
            Здесь размещаются данные организации или индивидуального предпринимателя, который оказывает услуги салона
            и обрабатывает заявки клиентов.
          </p>
        </section>

        <section className="requisites-card">
          <div className="requisites-card-header">
            <h2>Данные салона</h2>
            <p>Перед реальным запуском замените временные значения на актуальные юридические реквизиты.</p>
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
