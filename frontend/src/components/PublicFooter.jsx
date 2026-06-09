import { Link } from "react-router-dom";

const salonName = "MONO BEAUTY";

export default function PublicFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="public-footer">
      <div className="public-footer-brand">
        <span>{salonName}</span>
        <p>Премиальное пространство красоты</p>
      </div>
      <nav className="public-footer-links" aria-label="Юридическая информация">
        <Link to="/privacy">Политика конфиденциальности</Link>
        <Link to="/requisites">Реквизиты</Link>
        <Link to="/admin-login">Вход для сотрудников</Link>
      </nav>
      <p className="public-footer-copy">© {salonName}, {year}</p>
    </footer>
  );
}
