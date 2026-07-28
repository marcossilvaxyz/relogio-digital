"use strict";

// elementos
const elements = {
    hours: document.getElementById("hours"),
    minutes: document.getElementById("minutes"),
    seconds: document.getElementById("seconds"),
    day: document.getElementById("day"),
    fullDate: document.getElementById("full-date"),
    calendarDay: document.getElementById("calendar-day"),
    greetingText: document.getElementById("greeting-text"),
    greetingIcon: document.getElementById("greeting-icon"),
    timezone: document.getElementById("timezone"),
    utcOffset: document.getElementById("utc-offset"),
    clockDisplay: document.getElementById("clock-display"),
    accessibleTime: document.getElementById("accessible-time"),
    secondsProgress: document.getElementById("seconds-progress"),
    progressBar: document.querySelector("#seconds-progress span"),
    themeButton: document.getElementById("theme-toggle"),
    themeIcon: document.getElementById("theme-icon"),
    themeLabel: document.getElementById("theme-label"),
    formatButton: document.getElementById("format-toggle"),
    formatIcon: document.getElementById("format-icon"),
    clockFormat: document.getElementById("clock-format"),
    formatInfo: document.getElementById("format-info"),
    period: document.getElementById("period"),
    themeColor: document.querySelector('meta[name="theme-color"]')
};

// configurações e estado
const STORAGE_KEYS = {
    theme: "clock-theme",
    format: "clock-format"
};

const systemPrefersLight = window.matchMedia("(prefers-color-scheme: light)");

let is24Hours = readStorage(STORAGE_KEYS.format) !== "12";
let selectedTheme = readStorage(STORAGE_KEYS.theme);
let timerId = null;
let lastValues = {
    hours: "",
    minutes: "",
    seconds: "",
    date: "",
    greeting: "",
    accessibleMinute: ""
};

// armazenamento seguro
function readStorage(key) {
    try {
        return localStorage.getItem(key);
    } catch (error) {
        return null;
    }
}

function saveStorage(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch (error) {
        // O relógio continua funcionando caso o armazenamento esteja bloqueado.
    }
}

// tema
function applyTheme(theme, shouldSave = false) {
    const lightTheme = theme === "light";

    document.body.classList.toggle("light", lightTheme);
    document.documentElement.style.colorScheme = lightTheme ? "light" : "dark";

    elements.themeIcon.textContent = lightTheme ? "☀" : "☾";
    elements.themeLabel.textContent = lightTheme ? "Tema claro" : "Tema escuro";
    elements.themeButton.setAttribute("aria-pressed", String(lightTheme));
    elements.themeButton.setAttribute(
        "aria-label",
        lightTheme ? "Ativar tema escuro" : "Ativar tema claro"
    );

    if (elements.themeColor) {
        elements.themeColor.content = lightTheme ? "#eef2ff" : "#080b14";
    }

    if (shouldSave) {
        selectedTheme = theme;
        saveStorage(STORAGE_KEYS.theme, theme);
    }
}

function initializeTheme() {
    const initialTheme =
        selectedTheme === "light" || selectedTheme === "dark"
            ? selectedTheme
            : systemPrefersLight.matches
                ? "light"
                : "dark";

    applyTheme(initialTheme);
}

// formato do relógio
function updateFormatInterface() {
    const label = is24Hours ? "24 horas" : "12 horas";

    elements.formatIcon.textContent = is24Hours ? "24" : "12";
    elements.clockFormat.textContent = label;
    elements.formatInfo.textContent = label;
    elements.formatButton.setAttribute("aria-pressed", String(!is24Hours));
    elements.formatButton.setAttribute(
        "aria-label",
        is24Hours ? "Mudar para o formato de 12 horas" : "Mudar para o formato de 24 horas"
    );
    elements.period.hidden = is24Hours;
}

// periodo do dia
function getDayPeriod(hour) {
    if (hour >= 5 && hour < 12) {
        return {
            name: "morning",
            greeting: "Bom dia",
            icon: "🌅"
        };
    }

    if (hour >= 12 && hour < 18) {
        return {
            name: "afternoon",
            greeting: "Boa tarde",
            icon: "☀️"
        };
    }

    return {
        name: "night",
        greeting: "Boa noite",
        icon: "🌙"
    };
}

function updateGreeting(hour) {
    const period = getDayPeriod(hour);

    document.body.dataset.period = period.name;

    if (lastValues.greeting !== period.name) {
        elements.greetingText.textContent = period.greeting;
        elements.greetingIcon.textContent = period.icon;
        lastValues.greeting = period.name;
    }
}

// data e fuso horário
function capitalizeFirstLetter(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
}

function updateDate(now) {
    const dateKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;

    if (lastValues.date === dateKey) {
        return;
    }

    const weekday = new Intl.DateTimeFormat("pt-BR", {
        weekday: "long"
    }).format(now);

    const completeDate = new Intl.DateTimeFormat("pt-BR", {
        day: "numeric",
        month: "long",
        year: "numeric"
    }).format(now);

    elements.day.textContent = capitalizeFirstLetter(weekday);
    elements.fullDate.textContent = completeDate;
    elements.calendarDay.textContent = String(now.getDate()).padStart(2, "0");

    lastValues.date = dateKey;
}

function getUtcOffset(now) {
    const offsetMinutes = -now.getTimezoneOffset();
    const sign = offsetMinutes >= 0 ? "+" : "−";
    const hours = String(Math.floor(Math.abs(offsetMinutes) / 60)).padStart(2, "0");
    const minutes = String(Math.abs(offsetMinutes) % 60).padStart(2, "0");

    return `GMT${sign}${hours}:${minutes}`;
}

function updateTimezone(now = new Date()) {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const readableTimezone = timezone
        ? timezone.replace(/_/g, " ")
        : "Horário local";

    elements.timezone.textContent = readableTimezone;
    elements.timezone.title = readableTimezone;
    elements.utcOffset.textContent = getUtcOffset(now);
}

// animação dos números
function updateNumber(element, value, key) {
    if (lastValues[key] === value) {
        return;
    }

    element.textContent = value;
    lastValues[key] = value;

    const card = element.closest(".time-box");

    if (!card) {
        return;
    }

    card.classList.remove("update");
    void card.offsetWidth;
    card.classList.add("update");
}

// relógio
function updateClock() {
    const now = new Date();
    const originalHours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    const displayHours = is24Hours
        ? originalHours
        : originalHours % 12 || 12;

    const formattedHours = String(displayHours).padStart(2, "0");
    const formattedMinutes = String(minutes).padStart(2, "0");
    const formattedSeconds = String(seconds).padStart(2, "0");
    const amPm = originalHours >= 12 ? "PM" : "AM";

    updateNumber(elements.hours, formattedHours, "hours");
    updateNumber(elements.minutes, formattedMinutes, "minutes");
    updateNumber(elements.seconds, formattedSeconds, "seconds");

    updateGreeting(originalHours);
    updateDate(now);

    elements.period.textContent = amPm;
    elements.progressBar.style.width = `${(seconds / 59) * 100}%`;
    elements.secondsProgress.setAttribute("aria-valuenow", String(seconds));

    const spokenPeriod = is24Hours ? "" : ` ${amPm}`;
    const accessibleText =
        `${displayHours} horas, ${minutes} minutos e ${seconds} segundos${spokenPeriod}`;

    elements.clockDisplay.setAttribute("aria-label", accessibleText);

    const accessibleMinuteKey = `${originalHours}:${minutes}`;

    if (lastValues.accessibleMinute !== accessibleMinuteKey) {
        elements.accessibleTime.textContent = accessibleText;
        lastValues.accessibleMinute = accessibleMinuteKey;
    }

    document.title = `${formattedHours}:${formattedMinutes} • Relógio Digital`;
}

function startClock() {
    window.clearTimeout(timerId);
    updateClock();

    const millisecondsUntilNextSecond = 1000 - new Date().getMilliseconds();

    timerId = window.setTimeout(startClock, millisecondsUntilNextSecond);
}

// eventos
elements.themeButton.addEventListener("click", () => {
    const nextTheme = document.body.classList.contains("light")
        ? "dark"
        : "light";

    applyTheme(nextTheme, true);
});

elements.formatButton.addEventListener("click", () => {
    is24Hours = !is24Hours;
    saveStorage(STORAGE_KEYS.format, is24Hours ? "24" : "12");
    updateFormatInterface();

    lastValues.hours = "";
    lastValues.accessibleMinute = "";
    updateClock();
});

function handleSystemThemeChange(event) {
    if (!selectedTheme) {
        applyTheme(event.matches ? "light" : "dark");
    }
}

if (typeof systemPrefersLight.addEventListener === "function") {
    systemPrefersLight.addEventListener("change", handleSystemThemeChange);
} else if (typeof systemPrefersLight.addListener === "function") {
    systemPrefersLight.addListener(handleSystemThemeChange);
}

document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
        window.clearTimeout(timerId);
        return;
    }

    startClock();
    updateTimezone();
});

// inicialização
initializeTheme();
updateFormatInterface();
updateTimezone();
startClock();