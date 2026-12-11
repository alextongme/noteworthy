import React, { useEffect, useRef, useState } from "react";

// The lion's surroundings, drawn in the same flat triangles as the lion art.
// Every piece here is decoration: aria-hidden, no pointer events, and its
// motion is switched off in savanna.scss for prefers-reduced-motion.

// A lion's paw print: four toes over one wide pad.
export function Paw({ className = "" }) {
    return (
        <svg className={`paw ${className}`} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
            <path d="M16 14.5c-5 0-9 4.3-9 8.3 0 3 2.5 4.5 5 4 1.6-.3 2.6-1 4-1s2.4.7 4 1c2.5.5 5-1 5-4 0-4-4-8.3-9-8.3z" />
            <ellipse cx="6.4" cy="13" rx="2.5" ry="3.3" transform="rotate(-24 6.4 13)" />
            <ellipse cx="12.1" cy="7.2" rx="2.6" ry="3.6" transform="rotate(-8 12.1 7.2)" />
            <ellipse cx="19.9" cy="7.2" rx="2.6" ry="3.6" transform="rotate(8 19.9 7.2)" />
            <ellipse cx="25.6" cy="13" rx="2.5" ry="3.3" transform="rotate(24 25.6 13)" />
        </svg>
    );
}

// Prints in a line, left foot then right. `walking` loops them (a wait that
// is still going); `whenSeen` plays them once, the first time they scroll
// into view.
export function PawTrail({ count = 6, walking = false, whenSeen = false, className = "" }) {
    const ref = useRef(null);
    const [seen, setSeen] = useState(false);

    useEffect(() => {
        if (!whenSeen || !ref.current) return undefined;
        if (typeof IntersectionObserver === "undefined") {
            setSeen(true);
            return undefined;
        }
        const observer = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
                setSeen(true);
                observer.disconnect();
            }
        }, { threshold: 0.6 });
        observer.observe(ref.current);
        return () => observer.disconnect();
    }, [whenSeen]);

    const mode = walking ? " pawTrail--walking" : whenSeen ? ` pawTrail--whenSeen${seen ? " pawTrail--seen" : ""}` : "";

    return (
        <span ref={ref} className={`pawTrail${mode} ${className}`} aria-hidden="true">
            {Array.from({ length: count }, (_, i) => (
                <span className="pawTrail__step" key={i}>
                    <Paw />
                </span>
            ))}
        </span>
    );
}

// Loose triangles drifting off the hero lion's mane, which is already
// breaking apart in the artwork.
export function ManeShards() {
    return (
        <div className="maneShards" aria-hidden="true">
            {Array.from({ length: 9 }, (_, i) => (
                <span className="maneShards__shard" key={i} />
            ))}
        </div>
    );
}

// An umbrella thorn acacia, the flat-topped tree of the savanna.
function Acacia({ x, scale = 1, flip = false }) {
    return (
        <g transform={`translate(${x} 118) scale(${flip ? -scale : scale} ${scale})`}>
            <polygon className="savanna__near" points="-3,0 3,0 2,-30 10,-50 7,-52 0,-36 -9,-56 -12,-54 -3,-30" />
            <polygon className="savanna__near" points="-54,-52 -30,-66 4,-72 38,-66 56,-54 32,-48 0,-50 -30,-46" />
            <polygon className="savanna__far" points="-30,-66 4,-72 38,-66 14,-60 -12,-60" />
            <polygon className="savanna__near" points="-34,-40 -18,-48 2,-44 -14,-37" />
        </g>
    );
}

function Grass({ x, y = 132 }) {
    return (
        <g className="savanna__grass" transform={`translate(${x} ${y})`}>
            <polygon points="-10,0 -5,0 -15,-22" />
            <polygon points="-3,0 3,0 1,-32" />
            <polygon points="5,0 10,0 17,-19" />
        </g>
    );
}

// Three birds that cross the sky once every minute or so.
function Flock() {
    return (
        <div className="savanna__flock">
            {[0, 1, 2].map((i) => (
                <svg className="savanna__bird" viewBox="0 0 24 10" key={i} focusable="false">
                    <polygon points="0,3 6,1 12,6 18,1 24,3 18,4 12,10 6,4" />
                </svg>
            ))}
        </div>
    );
}

// The top edge of the near ground. The lions walk along it, so savanna.scss
// repeats these points in $ground: change both together.
const NEAR_EDGE = [[0, 132], [180, 124], [360, 134], [540, 126], [760, 136], [960, 128], [1160, 136], [1320, 128], [1440, 134]];
const NEAR_GROUND = `0,160 ${NEAR_EDGE.map((pt) => pt.join(",")).join(" ")} 1440,160`;

// Where the ground is at x, with the feet sunk a little into it.
function feetAt(x) {
    const i = NEAR_EDGE.findIndex(([px]) => px >= x);
    const [x1, y1] = NEAR_EDGE[i];
    const [x0, y0] = NEAR_EDGE[i - 1];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) + 1.5;
}

// One lion walking right, feet on y = 0. The legs swing in diagonal pairs
// (a and b) from the hip; the body, head and tail sit on top of them.
function Lion({ mane = false }) {
    return (
        <>
            <polygon className="savanna__leg savanna__leg--a" points="-16,-12 -10,-12 -11,-4 -12,0 -15,0 -14,-4" />
            <polygon className="savanna__leg savanna__leg--b" points="-14,-12 -8,-12 -9,-4 -10,0 -13,0 -12,-4" />
            <polygon className="savanna__leg savanna__leg--b" points="6,-11 11,-11 10.5,0 7.5,0" />
            <polygon className="savanna__leg savanna__leg--a" points="8,-11 13,-11 12.5,0 9.5,0" />
            <g className="savanna__lionBody">
                <polygon className="savanna__tail" points="-17,-15 -23,-11 -26,-5 -27,-7 -26,-2 -23,-4 -22,-9 -16,-12" />
                <polygon points="-18,-15 -15,-19 -2,-18 9,-20 14,-15 13,-8 2,-8 -10,-9 -17,-11" />
                {mane ? (
                    <>
                        <polygon points="4,-18 5,-24 8,-27 9,-31 13,-31 15,-34 18,-31 21,-31 22,-27 25,-24 24,-19 25,-15 22,-12 21,-8 17,-9 13,-6 11,-10 7,-11" />
                        <polygon points="18,-26 25,-23 27,-19 24,-16 19,-16" />
                        <polygon points="15,-28 17,-32 19,-28" />
                    </>
                ) : (
                    <>
                        <polygon points="8,-19 13,-24 19,-25 24,-21 26,-17 21,-15 14,-12" />
                        <polygon points="13,-24 14,-28 17,-25" />
                    </>
                )}
            </g>
        </>
    );
}

// A lioness, her cub and a male, walking left to right along the ground.
// They stand still with the lioness at PRIDE_X; when motion is allowed,
// savanna.scss walks each one along the ground, `behind` drawing units
// after the lioness.
const PRIDE_X = 660;
const PRIDE = [
    { role: "lioness", behind: 0, scale: 0.95 },
    { role: "cub", behind: 38, scale: 0.55 },
    { role: "male", behind: 80, scale: 1.1, mane: true },
];

function Pride() {
    return PRIDE.map(({ role, behind, scale, mane }) => (
        <g
            className={`savanna__walker savanna__walker--${role}`}
            transform={`translate(${PRIDE_X - behind} ${feetAt(PRIDE_X - behind)})`}
            style={{ "--behind": behind }}
            key={role}
        >
            <g className="savanna__near" transform={`scale(${scale})`}>
                <Lion mane={mane} />
            </g>
        </g>
    ));
}

const STARS = 16;

// The strip of land at the foot of a panel, and the sky over it. `time`
// sets where the day has got to: "day" (low sun), "sunset" (sun half gone),
// "dusk" (first stars) or "night" (moon and stars). `narrow` is for a panel
// that is only part of the window: it shows the half with the sun in it.
export function Savanna({ time = "day", birds = false, narrow = false, className = "" }) {
    const stars = time === "dusk" ? 5 : time === "night" ? STARS : 0;

    return (
        <div className={`savanna savanna--${time}${narrow ? " savanna--narrow" : ""} ${className}`} aria-hidden="true">
            {stars > 0 && (
                <div className="savanna__sky">
                    {Array.from({ length: stars }, (_, i) => (
                        <span className="savanna__star" key={i} />
                    ))}
                    {time === "night" && (
                        <svg className="savanna__moon" viewBox="0 0 40 40" focusable="false">
                            <path d="M22 3a17 17 0 1 0 15 24.5A14 14 0 0 1 22 3z" />
                        </svg>
                    )}
                </div>
            )}

            {birds && <Flock />}

            <svg className="savanna__land" viewBox={narrow ? "100 0 720 160" : "0 0 1440 160"} preserveAspectRatio="xMidYMax slice" focusable="false">
                {(time === "day" || time === "sunset") && (
                    <g className="savanna__sunGroup">
                        <circle className="savanna__glow" cx="500" cy="112" r="124" />
                        <circle className="savanna__glow" cx="500" cy="112" r="84" />
                        <polygon className="savanna__sun" points="500,66 523,72 540,89 546,112 540,135 523,152 500,158 477,152 460,135 454,112 460,89 477,72" />
                    </g>
                )}

                <polygon className="savanna__far" points="0,160 0,118 120,106 260,114 420,98 560,110 720,102 900,112 1060,100 1220,110 1340,102 1440,112 1440,160" />

                <Acacia x={236} scale={1.05} />
                <Acacia x={1300} scale={0.78} flip />
                {time !== "night" && <Acacia x={1010} scale={0.5} />}

                <Pride />

                <polygon className="savanna__near" points={NEAR_GROUND} />

                <Grass x={96} y={131} />
                <Grass x={372} y={136} />
                <Grass x={652} y={133} />
                <Grass x={884} y={136} />
                <Grass x={1150} y={138} />
                <Grass x={1392} y={134} />
            </svg>
        </div>
    );
}
