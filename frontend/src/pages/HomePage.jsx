import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import PublicFooter from "../components/PublicFooter";
import { hasMedia, mediaLibrary } from "../lib/media";
import { apiFetch } from "../lib/api";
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

const heroContacts = [
  {
    title: "Телеграм-канал",
    url: "https://t.me/example",
  },
  {
    title: "WhatsApp",
    url: "https://wa.me/79999999999",
  },
  {
    title: "Электронная почта",
    url: "mailto:example@mail.ru",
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

export default function HomePage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const heroMedia = mediaLibrary.home.hero;
  const [activePhotoIndex, setActivePhotoIndex] = useState(null);
  const [services, setServices] = useState([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState("");
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState("");
  const [brokenReviewPhotos, setBrokenReviewPhotos] = useState({});
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewForm, setReviewForm] = useState({ name: "", serviceId: "", text: "" });
  const [reviewError, setReviewError] = useState("");
  const [isReviewSubmitted, setIsReviewSubmitted] = useState(false);
  const [isReviewSubmitting, setIsReviewSubmitting] = useState(false);
  const touchStartX = useRef(null);
  const isLightboxOpen = activePhotoIndex !== null;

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
          setServicesError("Не удалось загрузить каталог услуг.");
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

  useEffect(() => {
    let isCurrent = true;

    apiFetch("/api/reviews", { skipRefresh: true })
      .then((data) => {
        if (isCurrent) {
          setReviews(data.reviews || []);
          setReviewsError("");
        }
      })
      .catch(() => {
        if (isCurrent) {
          setReviewsError("Не удалось загрузить отзывы.");
        }
      })
      .finally(() => {
        if (isCurrent) {
          setReviewsLoading(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  const closeLightbox = useCallback(() => {
    setActivePhotoIndex(null);
  }, []);

  const closeReviewModal = useCallback(() => {
    setIsReviewModalOpen(false);
    setReviewError("");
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

  useEffect(() => {
    if (!isReviewModalOpen) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeReviewModal();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [closeReviewModal, isReviewModalOpen]);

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

  const handleReviewBackdropClick = (event) => {
    if (event.target === event.currentTarget) {
      closeReviewModal();
    }
  };

  const handleReviewFieldChange = (event) => {
    const { name, value } = event.target;
    setReviewForm((currentForm) => ({ ...currentForm, [name]: value }));
    setReviewError("");
  };

  const handleReviewSubmit = async (event) => {
    event.preventDefault();

    if (!reviewForm.name.trim() || !reviewForm.serviceId || !reviewForm.text.trim()) {
      setReviewError("Заполните имя, выберите услугу и напишите отзыв.");
      return;
    }

    try {
      setIsReviewSubmitting(true);
      await apiFetch("/api/reviews", {
        method: "POST",
        body: {
          authorName: reviewForm.name.trim(),
          serviceId: Number(reviewForm.serviceId),
          text: reviewForm.text.trim(),
        },
        skipRefresh: true,
      });
      setIsReviewSubmitted(true);
      setReviewForm({ name: "", serviceId: "", text: "" });
      setReviewError("");
    } catch (error) {
      setReviewError(error?.data?.errors?.[0]?.message || error?.message || "Не удалось отправить отзыв.");
    } finally {
      setIsReviewSubmitting(false);
    }
  };

  const formatReviewDate = (value) => (
    value
      ? new Date(value).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" })
      : ""
  );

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
            <Link to="/" className="editorial-logo" aria-label="Восточные красоты">
              Восточные красоты
            </Link>
            <button className="editorial-menu-button" type="button" aria-label="Открыть меню">
              <span />
              <span />
            </button>
          </header>

          <div className="editorial-hero-content">
            <div className="editorial-hero-main">
              <p className="editorial-kicker">САЛОН-ПАРИКМАХЕРСКАЯ</p>
              <h1 className="editorial-title">
                Восточные
                <span>красоты</span>
              </h1>
              <p className="editorial-subtitle">
                Женские, мужские и детские стрижки. Окрашивание, укладки и профессиональный уход за волосами.
              </p>
              <Link to="/user" className="editorial-cta">
                Записаться
              </Link>
            </div>

            <div className="editorial-hero-info" aria-label="Информация о салоне">
              <article className="hero-info-panel">
                <p className="hero-info-label">Адрес</p>
                <p className="hero-address">
                  микрорайон Высокие Жаворонки, 6,
                  <span>деревня Малые Вязёмы</span>
                </p>
              </article>

              <article className="hero-info-panel hero-contacts-panel">
                <p className="hero-info-label">Связаться с нами</p>
                <div className="hero-contact-links">
                  {heroContacts.map((contact) => (
                    <a key={contact.title} href={contact.url} className="hero-contact-link">
                      {contact.title}
                    </a>
                  ))}
                </div>
              </article>
            </div>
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
            <div className="section-note space-note">
              <h3 className="section-note-title">Пространство, в котором спокойно</h3>
              <p className="section-note-text">
                Свет, чистота линий и продуманные детали помогают расслабиться с первых минут визита.
              </p>
              <p className="section-note-subtext">
                Каждая зона салона создана для комфорта клиента и точной работы мастера.
              </p>
            </div>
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
            {servicesLoading ? <p className="services-catalog-status">Загружаем услуги…</p> : null}
            {servicesError ? <p className="services-catalog-status services-catalog-status-error">{servicesError}</p> : null}
            {!servicesLoading && !servicesError && services.length === 0 ? (
              <p className="services-catalog-status">Каталог скоро будет обновлён.</p>
            ) : null}
            {services.map((service) => (
              <article key={service.id} className="services-catalog-item">
                <div className="services-catalog-copy">
                  <h3 className="services-catalog-name">{service.name}</h3>
                  {service.description ? <p className="services-catalog-text">{service.description}</p> : null}
                </div>
                <div className="services-catalog-tags" aria-label={`Стоимость услуги ${service.name}`}>
                  <span>{service.price === null ? "Цена по консультации" : `${Number(service.price).toLocaleString("ru-RU")} ₽`}</span>
                </div>
              </article>
            ))}
          </div>

          <div className="services-catalog-note">
            <div className="section-note">
              <h3 className="section-note-title">Не уверены в выборе услуги?</h3>
              <p className="section-note-text">
                Мастер поможет подобрать стрижку, цвет, уход или план восстановления волос во время консультации.
              </p>
            </div>
            <Link to="/user" className="services-catalog-action">
              Записаться
            </Link>
          </div>
        </section>

        <section className="testimonials-section" aria-labelledby="testimonials-title">
          <div className="testimonials-intro">
            <p className="testimonials-kicker">ОТЗЫВЫ</p>
            <h2 className="testimonials-title" id="testimonials-title">Что говорят клиенты</h2>
            <div className="section-note testimonials-note">
              <h3 className="section-note-title">Отзывы появляются после проверки</h3>
              <p className="section-note-text">
                Мы публикуем только реальные отзывы клиентов после модерации директором.
              </p>
            </div>
          </div>

          <div className="testimonials-content">
            <div className="testimonials-list">
              {reviewsLoading ? <p className="testimonials-status">Загружаем отзывы…</p> : null}
              {reviewsError ? <p className="testimonials-status testimonials-status-error">{reviewsError}</p> : null}
              {!reviewsLoading && !reviewsError && reviews.length === 0 ? (
                <p className="testimonials-status">Опубликованных отзывов пока нет.</p>
              ) : null}
              {reviews.map((review) => (
                <article key={review.id} className="testimonial-card">
                  {review.photo_url && !brokenReviewPhotos[review.id] ? (
                    <img
                      src={review.photo_url}
                      alt={`Фото к отзыву ${review.author_name}`}
                      className="testimonial-photo"
                      onError={() => setBrokenReviewPhotos((current) => ({ ...current, [review.id]: true }))}
                    />
                  ) : null}
                  <span className="testimonial-quote" aria-hidden="true">“</span>
                  <div className="testimonial-header">
                    <h3 className="testimonial-name">{review.author_name}</h3>
                    <p className="testimonial-meta">
                      {review.service_name || "Услуга салона"}
                      {review.created_at ? ` · ${formatReviewDate(review.created_at)}` : ""}
                    </p>
                  </div>
                  <p className="testimonial-text">{review.text}</p>
                </article>
              ))}
            </div>

            <div className="testimonials-actions">
              <button
                className="testimonial-open-button"
                type="button"
                onClick={() => {
                  setIsReviewModalOpen(true);
                  setIsReviewSubmitted(false);
                  setReviewError("");
                }}
              >
                Оставить отзыв
              </button>
              <p>Новые отзывы будут появляться после проверки директором.</p>
            </div>
          </div>
        </section>

        {isReviewModalOpen && (
          <div
            className="review-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-modal-title"
            onClick={handleReviewBackdropClick}
          >
            <div className="review-modal-panel">
              <div className="review-modal-header">
                <div>
                  <h2 id="review-modal-title">Оставить отзыв</h2>
                  <p>Ваш отзыв будет отправлен</p>
                </div>
                <button className="review-modal-close" type="button" onClick={closeReviewModal}>
                  Закрыть
                </button>
              </div>

              {isReviewSubmitted ? (
                <div className="review-modal-success">
                  <strong>Спасибо! Ваш отзыв отправлен на модерацию.</strong>
                  <p>После проверки директором отзыв появится на публичной странице.</p>
                </div>
              ) : (
                <form className="review-form" onSubmit={handleReviewSubmit}>
                  <label className="review-form-row">
                    <span>Имя</span>
                    <input
                      name="name"
                      type="text"
                      maxLength={120}
                      value={reviewForm.name}
                      onChange={handleReviewFieldChange}
                      placeholder="Ваше имя"
                      disabled={isReviewSubmitting}
                    />
                  </label>
                  <label className="review-form-row">
                    <span>Услуга</span>
                    <select
                      name="serviceId"
                      value={reviewForm.serviceId}
                      onChange={handleReviewFieldChange}
                      disabled={servicesLoading || services.length === 0 || isReviewSubmitting}
                    >
                      <option value="">
                        {servicesLoading ? "Загрузка услуг…" : "Выберите услугу"}
                      </option>
                      {services.map((service) => (
                        <option key={service.id} value={service.id}>{service.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="review-form-row">
                    <span>Отзыв</span>
                    <textarea
                      name="text"
                      maxLength={2000}
                      value={reviewForm.text}
                      onChange={handleReviewFieldChange}
                      placeholder="Расскажите, как прошёл ваш визит"
                      disabled={isReviewSubmitting}
                    />
                  </label>
                  {reviewError && <p className="review-form-error">{reviewError}</p>}
                  <button
                    className="review-submit-button"
                    type="submit"
                    disabled={isReviewSubmitting || servicesLoading || services.length === 0}
                  >
                    {isReviewSubmitting ? "Отправка…" : "Отправить отзыв"}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        <PublicFooter />
      </div>
    </div>
  );
}
