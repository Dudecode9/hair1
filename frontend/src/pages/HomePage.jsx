import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import PublicFooter from "../components/PublicFooter";
import { hasMedia, mediaLibrary } from "../lib/media";
import "./HomePage.css";

const salonPhotos = [
  {
    url: "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1200&q=85",
    title: "Зона ожидания",
  },
  {
    url: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1200&q=85",
    title: "Парикмахерский зал",
  },
  {
    url: "https://images.unsplash.com/photo-1610992015732-2449b76344bc?auto=format&fit=crop&w=1200&q=85",
    title: "Маникюрный кабинет",
  },
  {
    url: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=1200&q=85",
    title: "Косметологический кабинет",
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
  const [activePhotoIndex, setActivePhotoIndex] = useState(null);
  const touchStartX = useRef(null);
  const isLightboxOpen = activePhotoIndex !== null;

  const closeLightbox = useCallback(() => {
    setActivePhotoIndex(null);
  }, []);

  const showPreviousPhoto = useCallback(() => {
    setActivePhotoIndex((currentIndex) => {
      if (currentIndex === null) {
        return currentIndex;
      }

      return currentIndex === 0 ? salonPhotos.length - 1 : currentIndex - 1;
    });
  }, []);

  const showNextPhoto = useCallback(() => {
    setActivePhotoIndex((currentIndex) => {
      if (currentIndex === null) {
        return currentIndex;
      }

      return currentIndex === salonPhotos.length - 1 ? 0 : currentIndex + 1;
    });
  }, []);

  useEffect(() => {
    if (loading || !user) {
      return;
    }

    navigate(user.role === "director" ? "/director-dashboard" : "/admin-dashboard", {
      replace: true,
    });
  }, [loading, navigate, user]);

  useEffect(() => {
    if (!isLightboxOpen) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeLightbox();
      }

      if (event.key === "ArrowLeft") {
        showPreviousPhoto();
      }

      if (event.key === "ArrowRight") {
        showNextPhoto();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [closeLightbox, isLightboxOpen, showNextPhoto, showPreviousPhoto]);

  const handleLightboxTouchStart = (event) => {
    touchStartX.current = event.touches[0].clientX;
  };

  const handleLightboxTouchEnd = (event) => {
    if (touchStartX.current === null) {
      return;
    }

    const swipeDistance = touchStartX.current - event.changedTouches[0].clientX;
    touchStartX.current = null;

    if (Math.abs(swipeDistance) < 44) {
      return;
    }

    if (swipeDistance > 0) {
      showNextPhoto();
      return;
    }

    showPreviousPhoto();
  };

  const handleLightboxBackdropClick = (event) => {
    if (event.target === event.currentTarget) {
      closeLightbox();
    }
  };

  return (
    <div className="home-page">
      <div className="home-shell">
        <section className="editorial-hero" aria-label="Первый экран салона красоты">
          {hasMedia(heroMedia.url) ? (
            <img className="editorial-hero-image" src={heroMedia.url} alt={heroMedia.alt} />
          ) : (
            <div className="editorial-hero-fallback" aria-hidden="true" />
          )}
          <div className="editorial-hero-overlay" />

          <header className="editorial-nav">
            <Link to="/" className="editorial-logo" aria-label="MONO BEAUTY">
              MONO BEAUTY
            </Link>
            <button className="editorial-menu-button" type="button" aria-label="Открыть меню">
              <span />
              <span />
            </button>
          </header>

          <div className="editorial-hero-content">
            <p className="editorial-kicker">BEAUTY STUDIO</p>
            <h1 className="editorial-title">
              TIMELESS
              <span>BEAUTY</span>
            </h1>
            <p className="editorial-subtitle">Маникюр • Волосы • Косметология</p>
            <Link to="/user" className="editorial-cta">
              ЗАПИСАТЬСЯ
            </Link>
          </div>

          <div className="editorial-scroll-cue" aria-hidden="true">
            01 — SCROLL
          </div>
        </section>

        <section className="space-section" aria-labelledby="space-title">
          <div className="space-header">
            <p className="space-kicker">ИНТЕРЬЕР</p>
            <h2 className="space-title" id="space-title">
              Пространство,
              <span>созданное для красоты</span>
            </h2>
            <p className="space-description">
              Минимализм, комфорт и внимание к деталям.
              Мы создали пространство, в котором каждая процедура проходит в спокойной и эстетичной атмосфере.
            </p>
          </div>

          <div className="space-gallery" aria-label="Фотографии салона">
            {salonPhotos.map((photo, index) => (
              <button
                className="space-photo-card"
                key={photo.title}
                type="button"
                onClick={() => setActivePhotoIndex(index)}
                aria-label={`Открыть фото ${photo.title}`}
              >
                <span className="space-photo-frame">
                  <img className="space-photo" src={photo.url} alt={photo.title} />
                </span>
                <span className="space-photo-caption">
                  {String(index + 1).padStart(2, "0")} — {photo.title}
                </span>
              </button>
            ))}
          </div>

          <button className="space-view-all" type="button" onClick={() => setActivePhotoIndex(0)}>
            Смотреть все фотографии
          </button>
        </section>

        {isLightboxOpen && (
          <div
            className="space-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label="Просмотр фото салона"
            onClick={handleLightboxBackdropClick}
            onTouchStart={handleLightboxTouchStart}
            onTouchEnd={handleLightboxTouchEnd}
          >
            <button className="space-lightbox-close" type="button" onClick={closeLightbox} aria-label="Закрыть фото">
              ×
            </button>
            <button className="space-lightbox-arrow space-lightbox-prev" type="button" onClick={showPreviousPhoto} aria-label="Предыдущее фото">
              ‹
            </button>
            <img
              className="space-lightbox-image"
              src={salonPhotos[activePhotoIndex].url}
              alt={salonPhotos[activePhotoIndex].title}
            />
            <button className="space-lightbox-arrow space-lightbox-next" type="button" onClick={showNextPhoto} aria-label="Следующее фото">
              ›
            </button>
            <div className="space-lightbox-caption">
              <span>{String(activePhotoIndex + 1).padStart(2, "0")} / {String(salonPhotos.length).padStart(2, "0")}</span>
              <span>{salonPhotos[activePhotoIndex].title}</span>
            </div>
          </div>
        )}

        <section className="services-catalog" id="services" aria-labelledby="services-title">
          <div className="services-catalog-intro">
            <p className="services-catalog-kicker">УСЛУГИ</p>
            <h2 className="services-catalog-title" id="services-title">Услуги салона</h2>
            <p className="services-catalog-description">Ключевые услуги салона в понятном формате</p>
          </div>

          <div className="services-catalog-list">
            {services.map((service) => (
              <article key={service.title} className="services-catalog-item">
                <div className="services-catalog-copy">
                  <h3 className="services-catalog-name">{service.title}</h3>
                  <p className="services-catalog-text">{service.text}</p>
                </div>
                <ul className="services-catalog-tags" aria-label={`Характеристики услуги ${service.title}`}>
                  {service.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <div className="services-catalog-note">
            <p>
              Работаем по предварительной записи. Если вы не уверены в выборе услуги, мастер поможет подобрать
              оптимальное решение во время консультации.
            </p>
            <Link to="/user" className="services-catalog-action">
              Записаться
            </Link>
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
