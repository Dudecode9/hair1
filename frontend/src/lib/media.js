export const mediaLibrary = {
  home: {
    hero: {
      // Замените ссылку ниже на фото салона, мастера или результата работы.
      url: "https://avatars.mds.yandex.net/get-znatoki/470774/2a00000181106118eb5b33305e53617ed7e4/orig",
      alt: "Интерьер салона или работа мастера",
      label: "Фото салона",
      title: "Место для вашего визуального стиля",
      description: "Здесь можно показать интерьер, мастера или результат работы.",
    },
    company: {
      url: "",
      alt: "Команда салона красоты",
      label: "Команда",
      title: "Мастера и атмосфера",
      description: "Изображение для блока о салоне.",
    },
    persona: {
      url: "",
      alt: "Результат работы мастера",
      label: "Портфолио",
      title: "Примеры работ",
      description: "Изображение для дополнительного блока с портфолио.",
    },
  },
  publicPages: {
    request: {
      url: "",
      alt: "Консультация мастера",
      label: "Запись",
      title: "Онлайн-запись",
      description: "Изображение для страницы записи клиента.",
    },
    login: {
      url: "",
      alt: "Рабочее место администратора салона",
      label: "Вход",
      title: "Вход для сотрудников",
      description: "Изображение для страницы входа сотрудников.",
    },
  },
};

export function hasMedia(url) {
  return typeof url === "string" && url.trim().length > 0;
}
