export const QUOTES = [
  { uz: "Mukammallik bu odat. — Aristotel", en: "Excellence is a habit. — Aristotle" },
  { uz: "Mashqsiz iste'dod hech narsa emas. — Cristiano Ronaldo", en: "Talent without working hard is nothing. — Cristiano Ronaldo" },
  { uz: "Eng zo'rni hech kim tug'ma emas, ular ishlangan.", en: "Champions are not born, they are made." },
  { uz: "Har bir match — bu yangi imkoniyat.", en: "Every match is a new opportunity." },
  { uz: "Diqqat. Mehnat. G'alaba.", en: "Focus. Work. Win." },
  { uz: "Yutqazganlar tugatmaydi, tugatganlar yutqazmaydi.", en: "Losers quit, finishers win." },
  { uz: "Bir foiz har kuni — yiliga 37 baravar.", en: "One percent a day compounds 37x in a year." },
];

export function quoteOfTheDay(lang: "uz" | "en") {
  const day = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
  return QUOTES[day % QUOTES.length][lang];
}
