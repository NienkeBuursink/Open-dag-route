const screen = document.querySelector("main");
const actions = document.querySelector("footer");
const startButton = document.querySelector(".next-button");

const welcomeContent = screen.innerHTML;
const history = [];

let flow = {};
let currentStepId;

let sessions = {};
let selectedEducation;
let selectedSession;

function setProgress(percent) {
    document.documentElement.style.setProperty(
        "--progress-width",
        `${percent}%`
    );
}

function updateProgress() {
    const percent = Math.min(history.length * 20, 90);
    setProgress(percent);
}

async function startApp() {
    try {
        const [flowResponse, sessionsResponse] = await Promise.all([
            fetch("../src/flow.json"),
            fetch("../src/sessies.json")
        ]);

        if (!flowResponse.ok || !sessionsResponse.ok) {
            throw new Error("flow.json of sessies.json kon niet worden geladen.");
        }

        flow = await flowResponse.json();
        sessions = await sessionsResponse.json();

        renderWelcome();
        startButton.addEventListener("click", () => {
            renderStep("bestemming");
        });
    } catch (error) {
        console.error("De flow kon niet worden geladen:", error);
        screen.textContent = "De flow kon niet worden geladen.";
    }
}

function renderWelcome() {
    history.length = 0;
    setProgress(0);
    currentStepId = null;
    selectedEducation = null;
    selectedSession = null;

    screen.innerHTML = welcomeContent;
    actions.replaceChildren(startButton);
}

function renderStep(stepId) {
    const step = flow[stepId];

    if (!step) {
        renderNotReady(stepId);
        return;
    }

    let title = step.titel;
    let options = step.opties || [];

    if (step.bron === "sessies") {
        title = title.replace("[opleiding]", selectedEducation.tekst);

        options = (sessions[selectedEducation.id] || []).map((session) => ({
            tekst: session.soort,
            beschrijving: session.tijd,
            sessie: session
        }));
    }

    currentStepId = stepId;
    updateProgress();

    const heading = document.createElement("h1");
    heading.className = "step-header";
    heading.tabIndex = -1;
    heading.textContent = title;

    screen.replaceChildren(heading);

    if (step.beschrijving) {
        const description = document.createElement("p");
        description.textContent = step.beschrijving;
        screen.append(description);
    }

    const choiceList = document.createElement("ul");
    choiceList.className = "choice-list";

    options.forEach((option) => {
        const optionLi = document.createElement("li");
        optionLi.className = "choice card";

        const button = document.createElement("button");
        button.type = "button";

        const optionTitle = document.createElement("h2");
        optionTitle.className = "choice-title";
        optionTitle.textContent = option.tekst;
        button.append(optionTitle);

        if (option.beschrijving) {
            const description = document.createElement("p");
            description.className = "choice-description";
            description.textContent = option.beschrijving;
            button.append(description);
        }

        button.addEventListener("click", () => chooseOption(option));

        optionLi.append(button);
        choiceList.append(optionLi);
    });

    screen.append(choiceList);
    renderBackButton();
    heading.focus();
}

function chooseOption(option) {
    const step = flow[currentStepId];

    history.push({
        stepId: currentStepId,
    });

    if (option.sessie) {
        selectedSession = option.sessie;
        renderLastStep();
        return;
    }

    const nextStepId =
        option.volgendeStap || step.naKeuze || option.id;

    const nextStep = flow[nextStepId];

    if (
        currentStepId === "lerarenopleiding" ||
        nextStep?.bron === "sessies"
    ) {
        selectedEducation = {
            id: option.id,
            tekst: option.tekst
        };
    }

    renderStep(nextStepId);
}

function renderBackButton() {
    const backButton = document.createElement("button");
    backButton.className = "back";
    backButton.textContent = "← Terug";
    backButton.addEventListener("click", goBack);

    actions.replaceChildren(backButton);
}

function goBack() {
    const previousStep = history.pop();

    if (!previousStep) {
        renderWelcome();
        return;
    }

    renderStep(previousStep.stepId);
}

function renderNotReady(stepId) {
    const heading = document.createElement("h1");
    heading.tabIndex = -1;
    heading.textContent = "Deze stap is nog niet toegevoegd";

    const message = document.createElement("p");
    message.textContent =
        `De stap "${stepId}" staat nog niet in flow.json.`;

    screen.replaceChildren(heading, message);
    renderBackButton();
    heading.focus();
}

function renderLastStep() {
    setProgress(100);
    currentStepId = "sessie-bevestiging";

    const heading = document.createElement("h1");
    heading.className = "step-header";
    heading.tabIndex = -1;
    heading.textContent = "Leuk dat je naar deze bestemming wilt!";

    const sessionList = document.createElement("ul");
    sessionList.className = "card confirm"

    const education = document.createElement("h2");
    education.className = "choice-title";
    education.textContent = selectedEducation.tekst;

    const sessionType = document.createElement("li");
    sessionType.textContent = selectedSession.soort;

    const time = document.createElement("li");
    time.textContent = selectedSession.tijd;

    const location = document.createElement("li");
    location.textContent = `Locatie: ${selectedSession.lokaal}`;

    sessionList.append(education, sessionType, time, location);

    screen.replaceChildren(heading, sessionList);

    const routeButton = document.createElement("button");
    routeButton.className = "next-button";
    routeButton.textContent = "Toon me de weg →";
    routeButton.addEventListener("click", () => {
        sessionStorage.setItem("routeSession", JSON.stringify(selectedSession));
        window.location.href = "route.html";
    });

    renderBackButton();
    actions.prepend(routeButton);

    heading.focus();
}

startApp();