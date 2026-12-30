// Same format the receipt and the admissions spreadsheet require.
const isValidEmail = (value) => {
  const email = String(value || "").trim();
  return email.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email);
};

export { isValidEmail };
