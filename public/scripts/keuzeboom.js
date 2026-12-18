const screen = document.querySelector("main");
const actions = document.querySelector("footer");
const startButton = document.querySelector(".next-button");

const welcomeContent = screen.innerHTML;
const history = [];
let selectedChoice = null;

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
    selectedChoice = null;
    selectedSession = null;

    screen.innerHTML = welcomeContent;
    actions.replaceChildren(startButton);
}

// Hulpfunctie voor mooie uitlijning van de tijden in de sessies
function showTimes(element, tijden) {
    element.replaceChildren();

    tijden.forEach((tijd, index) => {
        const span = document.createElement("span");
        span.className = "time-slot";
        span.textContent = tijd;

        if (index < tijden.length - 1) {
            span.classList.add("has-divider");
        }

        element.append(span);
    });
}

function renderStep(stepId) {
    const currentStep = stepId === "sessies"
        ? { titel: "Wat wil je doen bij [opleiding]?" }
        : sessions[stepId] || flow[stepId];

    if (!currentStep) {
        renderNotReady(stepId);
        return;
    }

    let title = currentStep.titel;
    let description = currentStep.beschrijving || "";
    let options = currentStep.opties || [];

    if (stepId === "sessies") {
        const opleiding = sessions[selectedChoice];

        title = title.replace("[opleiding]", opleiding.naam);

        options = opleiding.sessies.map((sessie) => ({
            tekst: sessie.soort,
            beschrijving: sessie.tijden,
            sessie
        }));
    }

    const heading = document.createElement("h1");
    heading.className = "step-header";
    heading.tabIndex = -1;
    heading.textContent = title;
    screen.replaceChildren(heading);

    if (description != "") {
        const paragraph = document.createElement("p");
        paragraph.textContent = description;
        screen.append(paragraph);
    }

    if (currentStep.categorie) {
        options = Object.entries(sessions)
            .filter(([, opleiding]) =>
                opleiding.categorie === currentStep.categorie
            )
            .map(([id, opleiding]) => ({
                id,
                tekst: opleiding.naam,
                beschrijving: opleiding.beschrijving, 
                opleidingVoorVraag: opleiding.naam,
                options: opleiding.sessies
            }));
    }

    if (options != []) {
        const choiceList = document.createElement("ul");
        choiceList.className = "choice-list";

        options.forEach((option) => {
            const choiceLi = document.createElement("li");
            choiceLi.className = "choice card";
            const button = document.createElement("button");

            const choiceTitle = document.createElement("h2");
            choiceTitle.classList.add("choice-title");
            choiceTitle.textContent = option.tekst;

            choiceLi.append(button);
            button.append(choiceTitle)

            if (option.beschrijving) {
                const choiceDescription = document.createElement("p");
                choiceDescription.classList.add("choice-description");
                if (option.sessie) {
                    showTimes(choiceDescription, option.beschrijving);
                } else {
                    choiceDescription.textContent = option.beschrijving;
                }
                button.append(choiceDescription);
            }

            choiceList.append(choiceLi);

            button.addEventListener("click", () => {
                history.push({ stepId });

                if (option.sessie) {
                    selectedSession = option.sessie;
                    renderLastStep();
                    return;
                }

                const nextStepId =
                    option.volgendeStap || currentStep.volgendeStap || option.id;

                if (nextStepId === "sessies") {
                    selectedChoice = option.id;
                    console.log(selectedChoice);
                } else {
                    selectedChoice = null;
                }

                renderStep(nextStepId);
            });
        });

        screen.append(choiceList);
    }

    renderBackButton();
    updateProgress();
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
    console.log(selectedSession);

    const heading = document.createElement("h1");
    heading.className = "step-header";
    heading.tabIndex = -1;
    heading.textContent = "Leuk dat je naar deze bestemming wilt!";

    const sessionList = document.createElement("ul");
    sessionList.className = "card confirm"

    const education = document.createElement("h2");
    education.className = "choice-title";
    education.textContent = sessions[selectedChoice].naam;

    const sessionType = document.createElement("li");
    sessionType.textContent = selectedSession.soort;

    const time = document.createElement("li");
    showTimes(time, selectedSession.tijden);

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