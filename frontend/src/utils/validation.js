const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value) {
  return emailPattern.test(value.trim());
}

export function validateTicketForm({ clientName, phone, serviceId }) {
  if (!serviceId) {
    return "Выберите услугу.";
  }

  if (!clientName.trim()) {
    return "Укажите имя.";
  }

  if (clientName.trim().length < 2) {
    return "Имя должно быть не короче 2 символов.";
  }

  if (!phone.trim()) {
    return "Укажите номер телефона.";
  }

  if (phone.trim().length < 5) {
    return "Номер телефона должен быть не короче 5 символов.";
  }

  return "";
}

export function validateLoginForm({ email, password }) {
  if (!email.trim()) {
    return "Email is required.";
  }

  if (!isValidEmail(email)) {
    return "Enter a valid email address.";
  }

  if (!password) {
    return "Password is required.";
  }

  if (password.length < 8) {
    return "Password must be at least 8 characters.";
  }

  return "";
}

export function validateAdminMutationForm({ email, password }) {
  return validateLoginForm({ email, password });
}

export function validatePasswordForm(password, label = "Password") {
  if (!password) {
    return `${label} is required.`;
  }

  if (password.length < 8) {
    return `${label} must be at least 8 characters.`;
  }

  return "";
}
