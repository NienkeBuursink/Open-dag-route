const routeSession = JSON.parse(
    sessionStorage.getItem("routeSession") || "null"
);

const locatie = routeSession.lokaal;

const isHart = locatie?.toLowerCase().includes("hart");

// Elementen uit de HTML
const routeMain = document.querySelector(".route-main");
const stepCount = document.querySelector("#step-count");
const title = document.querySelector("#step-title");
const media = document.querySelector("#step-media");
const description = document.querySelector("#step-description");
const backButton = document.querySelector("#route-back");
const nextButton = document.querySelector("#route-next");

// MARK: Functions
function getBuildingAndFloor() {
    if (!locatie) {
        return { building: null, floor: null, roomCode: null };
    }

    const splitLocation = locatie.trim().split(/\s+/);
    const building = splitLocation.includes("(TTH)") ? "TTH" : "KSH";

    // Zoek roomCode buiten de if/else, zodat die ook teruggegeven kan worden
    const roomCode =
        splitLocation.find(token => /^\d{2}[AB]\d{2}$/i.test(token)) ?? null;

    let floor = null;

    if (splitLocation.includes("Hart")) {
        const floorToken = splitLocation.find(token => /^\d+e$/i.test(token));
        floor = floorToken ? parseInt(floorToken, 10) : null;
    } else {
        floor = roomCode ? Number(roomCode.slice(0, 2)) : null;
    }

    return { building, floor, roomCode };
}

const { building, floor, roomCode } = getBuildingAndFloor();

function renderRouteStep() {
    const step = routeSteps[currentStepIndex];
    const isEndScreen = step.mediaType === "end";

    stepCount.textContent = isEndScreen
        ? "Route voltooid"
        : `Stap ${currentStepIndex + 1} van ${routeSteps.length - 1}`;

    title.textContent = step.title;
    description.textContent = step.description;

    routeMain.classList.toggle("route-main--end", isEndScreen);
    media.hidden = isEndScreen;

    if (viewer) {
        viewer.destroy();
        viewer = null;
    }

    media.replaceChildren();

    if (step.mediaType === "panorama") {
        const panoramaElement = document.createElement("div");
        panoramaElement.id = "panorama";
        media.appendChild(panoramaElement);

        viewer = pannellum.viewer("panorama", {
            type: "equirectangular",
            panorama: step.src,
            autoLoad: true,
            minPitch: 0,
            maxPitch: 0,
            showControls: true,
            showFullscreenCtrl: true,
            mouseZoom: false
        });
    } else if (step.mediaType === "image") {
        const image = document.createElement("img");
        image.src = step.src;
        image.alt = step.title;
        media.appendChild(image);
    } else if (step.mediaType === "video") {
        const video = document.createElement("video");
        video.src = step.src;
        video.controls = true;
        video.playsInline = true;
        media.appendChild(video);
    }

    backButton.textContent = isEndScreen ? "← Vorige stap" : "← Terug";
    nextButton.textContent = isEndScreen
        ? "Andere sessie zoeken →"
        : "Volgende stap →";
}

function goNext() {
    if (currentStepIndex === routeSteps.length - 1) {
        window.location.href = "index.html"; // vervang door het juiste pad
        return;
    }

    currentStepIndex++;
    renderRouteStep();
}

function goBack() {
    if (currentStepIndex === 0) {
        window.location.href = "index.html";
        return;
    }

    currentStepIndex--;
    renderRouteStep();
}

// MARK: Steps
let destinationDescription;

if (isHart) {
    destinationDescription =
        "Het Hart bevindt zich in het midden van deze verdieping.";
} else {
    destinationDescription =
        `Kijk op de borden om je heen; deze wijzen je naar lokaal ${roomCode}.`;
}

const firstStep = {
    title: title.textContent.trim(),
    description: description.textContent.trim(),
    mediaType: "panorama",
    src: "images/route/panorama-begane-grond.png"
};

const routeSteps = [
    firstStep,
    {
        title: "Naar de goede verdieping",
        description: `Neem de trap of lift naar de ${floor}e verdieping.`,
        mediaType: "image",
        src: "images/route/trap.JPG"
    },
    {
        title: `Je bent op verdieping ${floor} aangekomen!`,
        description: destinationDescription,
        mediaType: "image",
        src: "images/route/toiletten.JPG"
    },
    {
        title: "Je bent aangekomen!",
        description: "Je hebt je bestemming bereikt. Wil je terugkijken of een andere sessie zoeken?",
        mediaType: "end"
    }
];




let currentStepIndex = 0;
let viewer;

nextButton.addEventListener("click", goNext);
backButton.addEventListener("click", goBack);

window.addEventListener("pageshow", () => {
    currentStepIndex = 0;
    renderRouteStep();
});