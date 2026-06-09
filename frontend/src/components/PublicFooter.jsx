import { Link } from "react-router-dom";

const salonName = "Beauty Studio";

export default function PublicFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="public-footer">
      <nav className="public-footer-links" aria-label="Юридическая информация">
        <Link to="/privacy">Политика конфиденциальности</Link>
        <Link to="/requisites">Реквизиты</Link>
      </nav>
      <p className="public-footer-copy">© {salonName}, {year}</p>
    </footer>
  );
}
