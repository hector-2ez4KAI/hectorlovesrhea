const lines = [
    "i never thought i'd feel this way about anyone.",
    "you're the first thing i think about when i wake up.",
    "i don't know how you do it, but you make everything better.",
    "with you, even the quiet moments feel special.",
    "i'm not good with words, but with you i want to try.",
    "you make me look forward to the end of the day.",
    "being with you feels like coming home.",
    "i'd choose you, every single time."
];

const mainLine = document.getElementById("line");
const heartTap = document.getElementById("heartTap");
const letterDate = document.getElementById("letterDate");

let currentIndex = 0;

const today = new Date();
letterDate.dateTime = today.toISOString().slice(0, 10);
letterDate.textContent = new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "long",
    day: "numeric"
}).format(today);

heartTap.addEventListener("click", () => {
    currentIndex = (currentIndex + 1) % lines.length;
    mainLine.textContent = lines[currentIndex];
});
