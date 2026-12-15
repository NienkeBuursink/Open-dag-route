const routeSession = JSON.parse(
    sessionStorage.getItem("routeSession") || "null"
);

const locatie = routeSession.lokaal;

const isHart = locatie?.toLowerCase().includes("hart") ?? false;
const isTTH = locatie?.toLowerCase().includes("tth") ?? false;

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

    if (isTTH) {
        floor--
    }

    return { building, floor, roomCode };
}

const { building, floor, roomCode } = getBuildingAndFloor();

function renderRouteStep() {
    const step = routeSteps[currentStepIndex];
    const isEndScreen = step.end === "true";

    stepCount.textContent = `Stap ${currentStepIndex + 1}`
    title.textContent = step.title;
    description.textContent = step.description;

    if (viewer) {
        viewer.destroy();
        viewer = null;
    }

    media.replaceChildren();

    if (step.mediaType === "panorama") {
        const panoramaElement = document.createElement("div");
        panoramaElement.id = "panorama";
        media.appendChild(panoramaElement);

        const commonConfig = {
            autoLoad: true,
            minPitch: 0,
            maxPitch: 0,
            showControls: true,
            showFullscreenCtrl: true,
            mouseZoom: false
        };

        if (step.scenes) {
            viewer = pannellum.viewer("panorama", {
                ...commonConfig,
                default: {
                    firstScene: step.firstScene,
                    sceneFadeDuration: 500
                },
                scenes: step.scenes
            });
        } else {
            viewer = pannellum.viewer("panorama", {
                ...commonConfig,
                type: "equirectangular",
                panorama: step.src,
                hotSpots: step.hotSpots ?? []
            });
        }
    } else if (step.mediaType === "image") {
        const image = document.createElement("img");
        image.src = step.src;
        image.alt = step.title;
        media.appendChild(image);
    } else if (step.mediaType === "video") {
        const video = document.createElement("video");
        video.controls = true;

        const source = document.createElement("source");
        source.src = step.src;
        source.type = "video/mp4";

        video.appendChild(source);
        media.appendChild(video);
        video.load();
    }

    backButton.textContent = isEndScreen ? "← Vorige stap" : "← Terug";
    nextButton.textContent = isEndScreen ? "Naar een andere sessie →" : "Volgende →"

}

function goNext() {
    if (currentStepIndex === routeSteps.length - 1) {
        window.location.href = "index.html";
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
    firstScene: "beganeGrond",
    scenes: {
        beganeGrond: {
            title: "Begane grond",
            type: "equirectangular",
            panorama: "images/route/panorama-begane-grond.png",
            compass: "true",
            northOffset: "247.5",
            hotSpots: [
                {
                    pitch: 10,
                    yaw: -19,
                    type: "scene",
                    text: "Naar de noordzijde",
                    sceneId: "noord"
                },
                {
                    pitch: 10,
                    yaw: 160,
                    type: "scene",
                    text: "Naar de zuidzijde",
                    sceneId: "zuid"
                }
            ]
        },

        noord: {
            title: "Noordzijde",
            type: "equirectangular",
            panorama: "images/route/panorama-liften-noord.png",
            compass: "true",
            northOffset: "247.5",
            hotSpots: [
                {
                    pitch: 15,
                    yaw: 204,
                    type: "scene",
                    text: "Naar het midden van de verdieping",
                    sceneId: "beganeGrond"
                }
            ]
        },

        zuid: {
            title: "Zuidzijde",
            type: "equirectangular",
            panorama: "images/route/panorama-liften-zuid.png",
            compass: "true",
            northOffset: "247.5",
            hotSpots: [
                {
                    pitch: 15,
                    yaw: 196,
                    type: "scene",
                    text: "Naar het midden van de verdieping",
                    sceneId: "beganeGrond"
                }
            ]
        }
    }
};

const routeSteps = [
    firstStep,
    {
        title: "Naar de goede verdieping",
        description: `Neem de trap of lift naar de ${floor}e verdieping.`,
        mediaType: "panorama",
        src: "images/route/panorama-liften-noord.png",
        hotSpots: [
            {
                pitch: 0,
                yaw: -60,
                type: "info",
                text: "Neem de lift"
            },
            {
                pitch: 0,
                yaw: 80,
                type: "info",
                text: "Ga met de trap"
            }
        ]
    },
    ...(isTTH ? [{
        title: "Naar Theo-Thijssenhuis",
        description: `Je bent op verdieping 4 aangekomen! Voor jouw bestemming moet je oversteken vanaf het Kohnstammhuis naar het Theo-Thijssenhuis. Volg het filmpje richting de noordzijde van het gebouw en steek over.`,
        mediaType: "video",
        src: "videos/filmpje-naar-tth.mp4",
        end: "true"
    }] : [{
        title: `Je bent op verdieping ${floor} aangekomen!`,
        description: destinationDescription,
        mediaType: "image",
        src: `images/verdieping/${floor}.jpg`,
        end: "true"
    }])
];




let currentStepIndex = 0;
let viewer;

nextButton.addEventListener("click", goNext);
backButton.addEventListener("click", goBack);

window.addEventListener("pageshow", () => {
    currentStepIndex = 0;
    renderRouteStep();
});