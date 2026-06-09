import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import PublicFooter from "../components/PublicFooter";
import { hasMedia, mediaLibrary } from "../lib/media";
import "./HomePage.css";

const advantages = [
  {
    index: "01",
    title: "Онлайн-запись",
    text: "Клиенты могут быстро выбрать услугу и оставить заявку в удобное время.",
  },
  {
    index: "02",
    title: "Презентация мастеров",
    text: "Расскажите о специалистах, их опыте и направлениях работы.",
  },
  {
    index: "03",
    title: "Работ",
    text: "Покажите стрижки, окрашивания и укладки, чтобы повысить доверие клиентов.",
  },
  {
    index: "04",
    title: "Понятные услуги",
    text: "Клиент сразу видит, какие услуги доступны и чем салон отличается.",
  },
];

const services = [
  {
    title: "Женские стрижки",
    text: "Подбор формы, длины и укладки под стиль клиента и повседневный ритм.",
    points: ["Форма", "Длина", "Образ"],
  },
  {
    title: "Мужские стрижки",
    text: "Аккуратные классические и современные стрижки с учетом структуры волос.",
    points: ["Классика", "Фейд", "Укладка"],
  },
  {
    title: "Детские стрижки",
    text: "Спокойный формат визита для ребенка и понятный результат для родителей.",
    points: ["Комфорт", "Форма", "Быстро"],
  },
  {
    title: "Окрашивание",
    text: "Обновление цвета, тонирование и подбор оттенка под внешность клиента.",
    points: ["Тон", "Цвет", "Блеск"],
  },
  {
    title: "Сложное окрашивание",
    text: "Блонд, растяжка цвета и мягкие переходы с предварительной консультацией.",
    points: ["Блонд", "AirTouch", "Растяжка"],
  },
  {
    title: "Укладки",
    text: "Повседневные и вечерние укладки для съемки, события или важной встречи.",
    points: ["Локоны", "Объем", "Образ"],
  },
  {
    title: "Уход за волосами",
    text: "Процедуры для мягкости, блеска и защиты волос после окрашивания или укладки.",
    points: ["Блеск", "Питание", "Защита"],
  },
  {
    title: "Консультация мастера",
    text: "Помощь с выбором стрижки, цвета, ухода или плана восстановления волос.",
    points: ["Диагностика", "Совет", "План"],
  },
  {
    title: "Восстановление волос",
    text: "Комплексный уход для сухих, ослабленных или поврежденных волос.",
    points: ["Плотность", "Уход", "Результат"],
  },
];

const workflow = [
  {
    step: "1",
    title: "Выберите услугу",
    text: "Клиент смотрит список услуг и выбирает подходящий вариант.",
  },
  {
    step: "2",
    title: "Оставьте заявку",
    text: "Указывает имя, телефон и удобное время для визита.",
  },
  {
    step: "3",
    title: "Получите подтверждение",
    text: "Администратор или мастер связывается с клиентом и подтверждает запись.",
  },
];

const masters = [
  {
    name: "Анна",
    role: "Колорист / стилист",
    text: "7 лет опыта. Специализация — сложные окрашивания и уход за волосами.",
  },
  {
    name: "Мария",
    role: "Парикмахер-универсал",
    text: "Создает женские и мужские стрижки, помогает подобрать форму и стиль.",
  },
  {
    name: "Екатерина",
    role: "Мастер укладок",
    text: "Работает с вечерними образами, локонами и уходовыми процедурами.",
  },
];

const portfolioItems = [
  "Окрашивание",
  "Женская стрижка",
  "Укладка",
  "До / после",
  "Уход и восстановление",
  "Консультация образа",
];

const reviews = [
  {
    title: "Аккуратная запись",
    text: "Очень понравилась стрижка и внимательное отношение мастера. Удобно, что можно записаться заранее.",
  },
  {
    title: "Точный цвет",
    text: "После окрашивания волосы выглядят ухоженно, а цвет получился именно таким, как я хотела.",
  },
  {
    title: "Понятный выбор",
    text: "Сайт сразу показывает услуги, мастеров и атмосферу салона — легко выбрать и записаться.",
  },
];

export default function HomePage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const heroMedia = mediaLibrary.home.hero;

  useEffect(() => {
    if (loading || !user) {
      return;
    }

    navigate(user.role === "director" ? "/director-dashboard" : "/admin-dashboard", {
      replace: true,
    });
  }, [loading, navigate, user]);

  return (
    <div className="home-page">
      <div className="home-shell">
        <header className="home-header">
          <div className="brand-lockup">
            <div className="brand-badge">BS</div>
            <div className="brand-copy">
              <p className="brand-title">Beauty Studio</p>
              <p className="brand-subtitle">Демонстрационный сайт для салона красоты</p>
            </div>
          </div>
          <div className="header-actions">
            <div className="header-note">Стрижки. Окрашивание. Уход. Запись.</div>
          </div>
        </header>

        <section className="hero">
          <div className="hero-card">
            <span className="eyebrow">Прекрасный сайт для салона красоты</span>
            <h1 className="hero-title">
              Красивый сайт <span>для лучшего салона красоты в Жаворонках</span>
            </h1>
            <p className="hero-description">
              Покажите клиентам услуги, мастеров и атмосферу вашего салона уже с первого экрана.
            </p>
            <div className="hero-actions">
              <Link to="/user" className="primary-button">
                Записаться онлайн
              </Link>
              <Link to="/knowledge" className="secondary-button">
                Посмотреть услуги
              </Link>
            </div>
            <div className="hero-points">
              <div className="hero-point">
                <strong>Запись</strong>
                <span>Форма помогает принять запрос и быстро связаться с клиентом</span>
              </div>
              <div className="hero-point">
                <strong>Мастера</strong>
                <span>Можно показать команду, специализацию и подход к работе</span>
              </div>
              <div className="hero-point">
                <strong>Конфеты</strong>
                <span>В подарок</span>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-photo-card">
              {hasMedia(heroMedia.url) ? (
                <>
                  {/* Замените ссылку в media.js на фото салона, мастера или результата работы. */}
                  <img className="hero-photo" src={heroMedia.url} alt={heroMedia.alt} />
                </>
              ) : (
                <div className="photo-fallback">
                  <span className="photo-label">{heroMedia.label}</span>
                  <strong>{heroMedia.title}</strong>
                  <span>{heroMedia.description}</span>
                </div>
              )}
              <div className="floating-badge">
                <strong>Визуальный акцент</strong>
                <span>Фото интерьера, мастера или результата работы можно заменить в одном месте.</span>
              </div>
            </div>
            <div className="glass-panel">
              <div className="metric-card">
                <span className="metric-value">5</span>
                <span className="metric-label">Основных направлений услуг</span>
              </div>
              <div className="metric-card">
                <span className="metric-value">24/7</span>
                <span className="metric-label">Форма записи доступна всегда</span>
              </div>
              <div className="metric-card">
                <span className="metric-value">1 экран</span>
                <span className="metric-label">Сразу видны стиль, услуги и действие</span>
              </div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="section-header">
            <p className="section-kicker">Преимущества</p>
            <h2 className="section-title">Сайт помогает салону выглядеть собранно и современно</h2>
          </div>
          <div className="feature-grid">
            {advantages.map((feature) => (
              <article key={feature.index} className="content-card">
                <span className="card-index">{feature.index}</span>
                <h3 className="card-title">{feature.title}</h3>
                <p className="card-text">{feature.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section" id="services">
          <div className="section-header">
            <p className="section-kicker">Услуги</p>
            <h2 className="section-title">Ключевые услуги салона в понятном формате</h2>
          </div>
          <div className="service-grid">
            {services.map((service) => (
              <article key={service.title} className="service-card">
                <h3 className="service-title">{service.title}</h3>
                <p className="service-text">{service.text}</p>
                <ul className="service-list">
                  {service.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section className="section">
          <article className="story-card">
            <div className="story-copy">
              <p className="section-kicker">Атмосфера</p>
              <h2 className="section-title">Атмосфера салона на сайте</h2>
              <p className="story-text">
                Добавьте фото интерьера, команды или выполненной работы, чтобы клиент заранее почувствовал стиль вашего пространства.
              </p>
              <ul className="note-list">
                <li>Фото интерьера помогает показать настроение салона.</li>
                <li>Портрет мастера делает запись более личной.</li>
                <li>Результаты работ помогают клиенту быстрее принять решение.</li>
              </ul>
            </div>
            <div className="story-photo-wrap">
              {hasMedia(heroMedia.url) ? (
                <img className="story-photo" src={heroMedia.url} alt="Фото интерьера салона или результата работы" />
              ) : (
                <div className="photo-fallback">
                  <span className="photo-label">Фото салона</span>
                  <strong>Интерьер, мастер или результат</strong>
                  <span>Здесь можно разместить фотографию, которая передает стиль пространства.</span>
                </div>
              )}
            </div>
          </article>
        </section>

        <section className="section">
          <div className="section-header">
            <p className="section-kicker">Мастера</p>
            <h2 className="section-title">Команда, которой клиент может доверять</h2>
          </div>
          <div className="service-grid">
            {masters.map((master) => (
              <article key={master.name} className="service-card">
                <span className="card-index">{master.name.slice(0, 1)}</span>
                <h3 className="service-title">{master.name}</h3>
                <p className="card-meta">{master.role}</p>
                <p className="service-text">{master.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="section-header">
            <p className="section-kicker">Портфолио</p>
            <h2 className="section-title">Примеры работ можно показать прямо на сайте</h2>
          </div>
          <div className="feature-grid">
            {portfolioItems.map((item, index) => (
              <article key={item} className="content-card">
                <span className="card-index">{String(index + 1).padStart(2, "0")}</span>
                <h3 className="card-title">{item}</h3>
                <p className="card-text">Место для фото работы, короткой подписи и результата, который увидит клиент.</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="section-header">
            <p className="section-kicker">Как проходит запись</p>
            <h2 className="section-title">Клиентский путь остается простым и понятным</h2>
          </div>
          <div className="timeline">
            {workflow.map((item) => (
              <article key={item.step} className="timeline-item">
                <span className="timeline-step">{item.step}</span>
                <h3 className="timeline-title">{item.title}</h3>
                <p className="timeline-text">{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="section-header">
            <p className="section-kicker">Отзывы</p>
            <h2 className="section-title">Блок доверия для новых клиентов</h2>
          </div>
          <div className="review-grid">
            {reviews.map((review) => (
              <article key={review.title} className="review-card">
                <h3 className="review-title">{review.title}</h3>
                <p className="review-text">{review.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="cta-panel">
          <div>
            <h2 className="cta-title">Сайт, который помогает салону выглядеть профессионально</h2>
            <p className="cta-text">Покажите услуги, мастеров и работы так, чтобы клиент захотел записаться.</p>
          </div>
          <div className="cta-actions">
            <Link to="/user" className="primary-button">
              Оставить заявку
            </Link>
            <Link to="/knowledge" className="secondary-button">
              Выбрать услугу
            </Link>
          </div>
        </section>

        <div style={{ display: "flex", justifyContent: "flex-end", margin: "-30px 0 34px" }}>
          <Link to="/admin-login" className="public-back-link" style={{ fontSize: "0.86rem", opacity: 0.62 }}>
            Вход для сотрудников
          </Link>
        </div>

        <PublicFooter />
      </div>
    </div>
  );
}
