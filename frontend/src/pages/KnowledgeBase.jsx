import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import PublicFooter from "../components/PublicFooter";
import { apiFetch } from "../lib/api";
import "./HomePage.css";

const categories = [
  { value: "", label: "Все услуги" },
  { value: "access", label: "Консультации" },
  { value: "software", label: "Стрижки" },
  { value: "hardware", label: "Окрашивание" },
  { value: "network", label: "Укладки" },
  { value: "services", label: "Уход" },
  { value: "other", label: "Другое" },
  { value: "general", label: "О салоне" },
];

const categoryLabels = Object.fromEntries(categories.map((item) => [item.value, item.label]));

export default function KnowledgeBase() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [articles, setArticles] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [title, setTitle] = useState("");
  const [authorName, setAuthorName] = useState(user?.email || "");
  const [newCategory, setNewCategory] = useState(searchParams.get("category") || "general");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const canEdit = user?.role === "admin" || user?.role === "director";

  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (search.trim()) {
      params.set("search", search.trim());
    }
    if (category) {
      params.set("category", category);
    }
    return params.toString();
  }, [category, search]);

  useEffect(() => {
    loadArticles();
  }, [query]);

  useEffect(() => {
    if (!authorName && user?.email) {
      setAuthorName(user.email);
    }
  }, [authorName, user]);

  async function loadArticles() {
    setLoading(true);
    setError("");
    try {
      const data = await apiFetch(`/api/knowledge${query ? `?${query}` : ""}`, { skipRefresh: true });
      setArticles(data.articles || []);
    } catch (requestError) {
      setError(requestError.message || "Не удалось загрузить материалы");
    } finally {
      setLoading(false);
    }
  }

  async function createArticle(event) {
    event.preventDefault();
    setError("");

    if (!title.trim() || !content.trim()) {
      setError("Заполните название и описание материала.");
      return;
    }

    if (!authorName.trim()) {
      setError("Укажите автора материала.");
      return;
    }

    try {
      setSaving(true);
      await apiFetch("/api/knowledge", {
        method: "POST",
        body: {
          title: title.trim(),
          category: newCategory,
          authorName: authorName.trim(),
          content: content.trim(),
        },
      });
      setTitle("");
      setNewCategory("general");
      setContent("");
      await loadArticles();
    } catch (requestError) {
      setError(requestError.message || "Не удалось создать материал");
    } finally {
      setSaving(false);
    }
  }

  async function deleteArticle(id) {
    setError("");
    try {
      setDeletingId(String(id));
      await apiFetch(`/api/knowledge/${id}`, { method: "DELETE" });
      await loadArticles();
    } catch (requestError) {
      setError(requestError.message || "Не удалось удалить материал");
    } finally {
      setDeletingId("");
    }
  }

  return (
    <div className="public-page">
      <div className="public-layout">
        <div className="public-topbar">
          <Link to="/" className="public-back-link">
            ← На главную
          </Link>
          <div className="header-note">Услуги и материалы салона</div>
        </div>

        <section className="public-panel">
          <div className="public-content">
            <span className="eyebrow">Витрина услуг</span>
            <h2>Стрижки, окрашивание, укладки и уход</h2>
            <p>Здесь салон может показать услуги, рекомендации мастеров, примеры описаний процедур и ответы на частые вопросы клиентов.</p>

            <div className="knowledge-toolbar">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Поиск по услугам"
                className="form-input"
              />
              <select value={category} onChange={(event) => setCategory(event.target.value)} className="form-input">
                {categories.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            {error ? <div className="form-message error">{error}</div> : null}
            {loading ? <p>Загрузка...</p> : null}

            <div className="knowledge-grid">
              {articles.length === 0 && !loading ? (
                <article className="content-card">
                  <h3 className="card-title">Материалов пока нет</h3>
                  <p className="card-text">Добавьте описание услуги, рекомендацию мастера или пример работы для демонстрации клиенту.</p>
                </article>
              ) : (
                articles.map((article) => (
                  <article key={article.id} className="content-card">
                    <span className="card-index">{categoryLabels[article.category] || article.category}</span>
                    <h3 className="card-title">{article.title}</h3>
                    {article.author_name ? <p className="card-meta">Автор: {article.author_name}</p> : null}
                    <p className="card-text">{article.content}</p>
                    {canEdit ? (
                      <button
                        type="button"
                        onClick={() => deleteArticle(article.id)}
                        disabled={deletingId === String(article.id)}
                        className="secondary-button knowledge-delete-button"
                      >
                        {deletingId === String(article.id) ? "Удаление..." : "Удалить"}
                      </button>
                    ) : null}
                  </article>
                ))
              )}
            </div>
          </div>
        </section>

        {canEdit ? (
          <section className="public-panel knowledge-editor">
            <div className="public-content">
              <span className="eyebrow">Добавление материала</span>
              <h2>Создать описание услуги</h2>
              <form onSubmit={createArticle} className="public-form">
                <div className="form-row">
                  <label htmlFor="knowledge-title">Название</label>
                  <input
                    id="knowledge-title"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    className="form-input"
                    maxLength={255}
                    disabled={saving}
                  />
                </div>
                <div className="form-row">
                  <label htmlFor="knowledge-author">Автор</label>
                  <input
                    id="knowledge-author"
                    value={authorName}
                    onChange={(event) => setAuthorName(event.target.value)}
                    className="form-input"
                    maxLength={255}
                    disabled={saving}
                    placeholder="Например: мастер Анна"
                  />
                </div>
                <div className="form-row">
                  <label htmlFor="knowledge-category">Раздел</label>
                  <select
                    id="knowledge-category"
                    value={newCategory}
                    onChange={(event) => setNewCategory(event.target.value)}
                    className="form-input"
                    disabled={saving}
                  >
                    {categories.filter((item) => item.value).map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-row">
                  <label htmlFor="knowledge-content">Описание</label>
                  <textarea
                    id="knowledge-content"
                    value={content}
                    onChange={(event) => setContent(event.target.value)}
                    className="form-textarea"
                    disabled={saving}
                  />
                </div>
                <button type="submit" className="primary-button" disabled={saving}>
                  {saving ? "Сохранение..." : "Сохранить"}
                </button>
              </form>
            </div>
          </section>
        ) : null}

        <PublicFooter />
      </div>
    </div>
  );
}
