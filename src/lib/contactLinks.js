export function formatMobilePhone(phone) {
  return phone.replace(/^(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3')
}

export function phoneHref(phone) {
  return `tel:+351${phone}`
}

export function emailHref(email) {
  return `mailto:${encodeURIComponent(email).replaceAll('%40', '@')}`
}
