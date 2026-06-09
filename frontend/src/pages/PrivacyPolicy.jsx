import { Link } from "react-router-dom";
import PublicFooter from "../components/PublicFooter";
import "./HomePage.css";

const sections = [
  {
    title: "Какие данные собираются",
    text: "При отправке заявки салон получает имя и номер телефона. Эти данные помогают администратору понять, как обратиться к клиенту и как связаться для подтверждения записи.",
  },
  {
    title: "Зачем нужны данные",
    text: "Данные используются только для записи на услугу, обратной связи, уточнения времени визита и обработки обращения клиента.",
  },
  {
    title: "Как данные хранятся",
    text: "Заявки хранятся в закрытом рабочем разделе сайта. Доступ к ним есть только у сотрудников, которым он нужен для обработки записи.",
  },
  {
    title: "Кому данные передаются",
    text: "Данные не продаются и не передаются третьим лицам для рекламы. Техническая обработка может выполняться через сервисы, которые обеспечивают работу сайта и защищенное соединение.",
  },
  {
    title: "Как отозвать согласие",
    text: "Клиент может написать на контактный email салона и попросить удалить заявку или прекратить обработку персональных данных.",
  },
];

export default function PrivacyPolicy() {
  return (
    <div className="public-page">
      <div className="public-layout">
        <div className="public-topbar">
          <Link to="/" className="public-back-link">
            ← Вернуться на главную
          </Link>
          <div className="header-note">Забота о данных клиентов</div>
        </div>

        <section className="legal-hero">
          <span className="eyebrow">Документы салона</span>
          <h1>Политика конфиденциальности</h1>
          <p>
            Мы бережно относимся к информации, которую клиент оставляет при записи.
            Ниже простым языком описано, какие данные нужны салону и как они используются.
          </p>
        </section>

        <section className="legal-grid">
          {sections.map((section) => (
            <article key={section.title} className="legal-card">
              <h2>{section.title}</h2>
              <p>{section.text}</p>
            </article>
          ))}
        </section>

        <section className="legal-note">
          <h2>Дата обновления</h2>
          <p>09 июня 2026 года</p>
        </section>

        <PublicFooter />
      </div>
    </div>
  );
}
