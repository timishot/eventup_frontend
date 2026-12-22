import type { Kind } from "./kinds";
import type { Photo } from "./photos";

// Examples, so a new visitor has something to look through. Each one comes round
// again every four weeks, and its page says that it is an example.
const names = ["Ada", "Tunde", "Zainab", "Chidi", "Ngozi", "Femi", "Halima", "Emeka", "Bisi", "Sade", "Ibrahim", "Kemi", "Uche", "Yusuf", "Amaka", "Dayo", "Efe", "Musa", "Ife", "Obinna", "Simi", "Kunle", "Aisha", "Tobi", "Nneka", "Segun", "Hauwa", "Ebuka", "Lola", "Bayo", "Chioma", "Wale", "Fatima", "Jide", "Ronke", "Ikenna"];

type Example = {
  id: string; host: string; title: string; about: string; place: string; kind: Kind; photo: Photo;
  day: number; from: number; hours: number; price: number; room?: number; going: number;
  polls: { text: string; choices: [string, number][] }[];
  questions: { text: string; seconds: number; answer?: string }[];
};

const examples: Example[] = [
  {
    id: "firstjob", host: "Open Chairs", title: "How I got my first job", kind: "talks", photo: "mic", place: "Old GRA, Port Harcourt",
    about: "Four people take ten minutes each to tell the truth about how they got their first job. The rest of the evening is for your questions.\n\nAsk them here before you come. The ones most people want answered go first.",
    day: 5, from: 17, hours: 2, price: 1000, room: 80, going: 22,
    polls: [{ text: "Where are you right now?", choices: [["Still studying", 9], ["Looking", 10], ["Working", 3]] }],
    questions: [{ text: "Did anyone get hired without knowing someone inside?", seconds: 14 }, { text: "How many did you apply to before the first yes?", seconds: 10 }],
  },
  {
    id: "jollof", host: "Big Pot Club", title: "Jollof over open fire", kind: "food", photo: "cook", place: "Muri Okunola Park, Victoria Island",
    about: "Eight cooks, eight fires and one long table. Your ticket gets you a small plate from every pot, and the vote decides who wins.\n\nWe count at nine, just before the last of the rice goes.",
    day: 9, from: 18.5, hours: 3.5, price: 3500, going: 36,
    polls: [{ text: "Where does the best jollof come from?", choices: [["Nigeria", 24], ["Ghana", 7], ["Senegal", 4]] }, { text: "Do you eat the bottom of the pot?", choices: [["Yes, always", 19], ["No, leave it", 5]] }],
    questions: [{ text: "Will there be a pot without meat?", seconds: 9, answer: "Two of the eight are meat free, and both are marked." }],
  },
  {
    id: "highlife", host: "Third Floor Sessions", title: "Highlife, live", kind: "music", photo: "drums", place: "Freedom Park, Lagos Island",
    about: "Two bands, one small stage and a dance floor that fills up early. The first band plays the old songs. The second plays until midnight.\n\nThe gate opens an hour before. Come then if you want a table.",
    day: 4, from: 20, hours: 4, price: 5000, room: 120, going: 31,
    polls: [{ text: "What should the band close with?", choices: [["Sweet Mother", 14], ["Joromi", 6], ["Osondi Owendi", 9]] }],
    questions: [{ text: "Is there parking close by?", seconds: 7, answer: "Yes, the car park on Broad Street stays open until one." }, { text: "Can I come with my ten year old?", seconds: 3 }],
  },
  {
    id: "clay", host: "Studio Ìkòkò", title: "Clay after dark", kind: "art", photo: "pots", place: "Bodija, Ibadan",
    about: "Two quiet hours at the wheel by lamplight, for people who have never touched clay. We show you how to start, then leave you to it.\n\nEverything you make is fired for you to collect the week after.",
    day: 16, from: 21.5, hours: 2, price: 8000, room: 16, going: 13,
    polls: [{ text: "What are you making?", choices: [["A mug", 6], ["A bowl", 3], ["I'll find out there", 4]] }],
    questions: [{ text: "Should I wear old clothes?", seconds: 4, answer: "Yes, and short sleeves if you can." }],
  },
  {
    id: "overnight", host: "Code Akure", title: "An app by sunrise", kind: "tech", photo: "screens", place: "Alagbaka, Akure",
    about: "Come at eleven with a laptop and an idea. Leave at six with a small app that is online and yours.\n\nNo experience needed. There is one helper for every five people, and a lot of coffee.",
    day: 12, from: 23, hours: 7, price: 0, room: 40, going: 27,
    polls: [{ text: "What do you want to build?", choices: [["A to-do list", 4], ["A price tracker", 11], ["A quiz game", 8]] }],
    questions: [{ text: "My laptop is quite old. Will it cope?", seconds: 6, answer: "If it opens a browser, it will cope." }, { text: "Is there somewhere to nap?", seconds: 11 }],
  },
  {
    id: "bridge", host: "Slow Runners Lagos", title: "Over the bridge at first light", kind: "sport", photo: "bridge", place: "Falomo roundabout, Ikoyi",
    about: "Five kilometres from Ikoyi to Lekki and back, at a pace where you can still talk. We start in the dark and the sun comes up while we're on the bridge.\n\nNobody gets left behind, and there is agege bread at the end.",
    day: 19, from: 5.5, hours: 2, price: 0, going: 24,
    polls: [{ text: "How far do you want to go?", choices: [["Five kilometres", 12], ["Ten kilometres", 8]] }],
    questions: [{ text: "Can I walk it instead?", seconds: 8, answer: "Yes, about a third of us do." }],
  },
];

const HOUR = 3_600_000;

export function seed() {
  const out: { sql: string; args: (string | number | null)[] }[] = [];
  const now = Date.now();
  // Midnight in Lagos today. Lagos is UTC+1 all year.
  const midnight = Math.floor((now + HOUR) / (24 * HOUR)) * 24 * HOUR - HOUR;
  const person = (id: string, name: string, i: number) =>
    out.push({ sql: "INSERT OR IGNORE INTO people (id, name, skin, sleeve, pose, example, created) VALUES (?, ?, ?, ?, ?, 1, ?)", args: [id, name, [0, 1, 2, 1, 0, 3, 2, 1, 4][i % 9], (i * 5 + (i >> 2)) % 6, [0, 0, 1, 0, 2, 0, 0][i % 7], now] });

  names.forEach((n, i) => person(`x-${i}`, n, i));
  examples.forEach((e, k) => {
    person(`h-${e.id}`, e.host, k + 2);
    const starts = midnight + (e.day * 24 + e.from) * HOUR;
    out.push({
      sql: "INSERT OR IGNORE INTO events (id, host, title, about, place, kind, photo, starts, ends, price, room, every, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 28, ?)",
      args: [e.id, `h-${e.id}`, e.title, e.about, e.place, e.kind, e.photo, starts, starts + e.hours * HOUR, e.price, e.room ?? null, now],
    });
    const who = (i: number) => `x-${(i * 7 + k * 5) % names.length}`;
    for (let i = 0; i < e.going; i++) out.push({ sql: "INSERT OR IGNORE INTO going VALUES (?, ?, ?)", args: [e.id, who(i), now - i] });
    e.polls.forEach((p, pi) => {
      const poll = `${e.id}-p${pi}`;
      out.push({ sql: "INSERT OR IGNORE INTO polls VALUES (?, ?, ?, 1, ?)", args: [poll, e.id, p.text, now - pi] });
      let i = 0;
      p.choices.forEach(([text, n], ci) => {
        out.push({ sql: "INSERT OR IGNORE INTO choices VALUES (?, ?, ?, ?)", args: [`${poll}-${ci}`, poll, text, ci] });
        for (let v = 0; v < n; v++) out.push({ sql: "INSERT OR IGNORE INTO votes VALUES (?, ?, ?, ?)", args: [poll, who(i++), `${poll}-${ci}`, now] });
      });
    });
    e.questions.forEach((q, qi) => {
      const id = `${e.id}-q${qi}`;
      out.push({ sql: "INSERT OR IGNORE INTO questions VALUES (?, ?, ?, ?, ?, ?, ?)", args: [id, e.id, who(qi + 3), q.text, q.answer ?? null, q.answer ? 1 : 0, now - qi] });
      for (let i = 0; i < q.seconds; i++) out.push({ sql: "INSERT OR IGNORE INTO seconds VALUES (?, ?)", args: [id, who(i + 9)] });
    });
  });
  return out;
}
