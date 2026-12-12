import { cosmicSyntax, gestureOfControl, spatialCanvas } from './td-projects';

export type Link = { label: string; href: string };

/** a YouTube video; youtube is the video id */
export type Video = { youtube: string; title: string; caption?: string };

/** an image; src is a path under public/ */
export type Figure = {
  src: string;
  alt: string;
  caption?: string;
  /** show the whole image at its own shape instead of cropping to 16:10 (for wide diagrams) */
  natural?: boolean;
};

export type CaseStudy = {
  /** three-line summary at the top of the page */
  summary?: { question: string; built: string };
  /** earlier work this project builds on or sits next to */
  related?: { title: string; by: string; year?: string; note: string; href?: string }[];
  /** who made what */
  credits?: { name: string; role: string }[];
  /** short facts shown under the title, e.g. Year / Type / Role */
  meta?: { label: string; value: string }[];
  tags?: string[];
  links?: Link[];
  /** a wide image under the intro */
  hero?: Figure;
  /** a video shown at the top of the page */
  video?: Video;
  /** an interactive demo embedded on the page; src is a path under public/ */
  demo?: { src: string; title: string; caption?: string };
  /** figures show full width after their section, two to a row when paired */
  sections?: { heading: string; paragraphs: string[]; code?: string; figures?: Figure[]; videos?: Video[] }[];
  /** "Built with" list */
  tech?: string[];
};

export type Body = {
  slug: string;
  title: string;
  blurb: string;
  /** short line shown in previews */
  tagline?: string;
  /** path under public/, e.g. 'covers/cosmic-syntax.webp'; painted placeholder when missing */
  cover?: string;
  /** full project page content; pages without it show title + blurb only */
  caseStudy?: CaseStudy;
};

export type Galaxy = {
  id: 'work' | 'play' | 'about';
  name: string;
  tagline: string;
  hue: string;
  bodies: Body[];
};

const gestureTape: Body = {
  slug: 'gesture-tape',
  title: 'Gesture Tape',
  tagline: 'Record hand tracking once, replay it forever',
  blurb:
    'A tiny open-source tool that records MediaPipe hand tracking as JSON and plays it back, so gesture interfaces can be built and tested without standing in front of a camera.',
  cover: 'covers/gesture-tape.webp',
  caseStudy: {
    summary: {
      question: 'How do you test a gesture interface without performing the gesture every single time?',
      built: 'The recorder, a drop-in player with the same API as MediaPipe, smooth frame blending, sample tapes and tests. No dependencies.',
    },
    related: [
      { title: 'VCR', by: 'Myron Marston', note: 'A Ruby library that records real web traffic once and replays it in tests. Gesture Tape does the same for hands.' },
      { title: 'MediaPipe Hand Landmarker', by: 'Google', note: 'The hand tracker that Gesture Tape records and imitates.' },
    ],
    credits: [
      { name: 'Nish', role: 'concept, design & development' },
    ],
    meta: [
      { label: 'Year', value: '2026' },
      { label: 'Type', value: 'Open-source tool' },
      { label: 'Role', value: 'Design & development' },
    ],
    tags: ['Hand tracking', 'MediaPipe', 'Developer tools', 'Open source'],
    links: [
      { label: 'Open the demo full screen', href: 'gesture-tape/index.html' },
      { label: 'Source on GitHub', href: 'https://github.com/Nishithr7/gesture-tape' },
    ],
    demo: {
      src: 'gesture-tape/index.html?embed',
      title: 'Gesture Tape player',
      caption:
        'Sample tape: generated hands doing an open palm, a wave, a fist, a pinch-drag and a two-hand stretch. Scrub the timeline, or try ¼× with Interpolate off to see the raw frames.',
    },
    sections: [
      {
        heading: 'Why',
        paragraphs: [
          'Building gesture interfaces like Lumen means testing with your body. Every change to a pinch threshold meant standing up, raising my hands and repeating the same motion for the webcam, and no two takes were ever the same.',
          'Gesture Tape lets me perform a gesture once, save it, and replay the exact same motion as many times as I need, at any speed, without a camera.',
        ],
      },
      {
        heading: 'How it works',
        paragraphs: [
          'The recorder wraps MediaPipe’s HandLandmarker. The app keeps working as before, and every frame goes on tape with its real timestamp, including moments when no hands are visible.',
          'The player has the same detectForVideo() call and returns the same result shape as MediaPipe, so switching between the live camera and a tape is a one-line change.',
        ],
        code: `const hands = useTape
  ? new TapePlayer(await loadTape('pinch-drag.tape.json'))
  : handLandmarker;

// unchanged code
const result = hands.detectForVideo(video, performance.now());`,
      },
      {
        heading: 'Design decisions',
        paragraphs: [
          'Drop-in first. The tool is only useful if adopting it costs nothing, so it copies MediaPipe’s API instead of inventing its own.',
          'Smooth playback. The player blends between recorded frames, matching hands by side and position, so a 30 fps tape stays smooth at 60 fps, in slow motion or while scrubbing.',
          'Readable tapes. A tape is plain JSON with one frame per line, so it can be trimmed, mirrored, joined and diffed like any other file, and used in automated tests.',
        ],
      },
      {
        heading: 'What’s next',
        paragraphs: [
          'Growing it into a small gesture library: the grab, drag and scale events and the two-person tracking from Lumen, with tapes as the way to test them.',
        ],
      },
    ],
    tech: ['JavaScript (no dependencies)', 'MediaPipe Tasks Vision', 'Canvas 2D', 'Node test runner'],
  },
};

const lumen: Body = {
  slug: 'lumen',
  title: 'Lumen',
  tagline: 'Study anything, together',
  blurb:
    'A shared study table in the browser. Two people stand at one projected surface, summon a subject by voice (a human brain, the solar system, a city), take it apart with their hands, and watch it turn from a blueprint drawing into a solid object as they come to understand it together.',
  cover: 'covers/lumen.webp',
  caseStudy: {
    summary: {
      question: 'What if a model showed what two people have understood together, instead of only what is there?',
      built: 'The concept, interaction design and all the code: three.js scenes and shaders, hand tracking for two people, voice editing with Claude, and a subject format anyone can write.',
    },
    related: [
      { title: 'Videoplace', by: 'Myron Krueger', year: '1970s–80s', note: 'Early room-scale work where the body itself was the input, with no gloves or controllers.' },
      { title: 'inFORM', by: 'MIT Tangible Media Group', year: '2013', note: 'A shape-changing table for touching digital information with your hands.' },
      { title: 'Dynamicland', by: 'Bret Victor and collaborators', year: '2017–', note: 'A building where computing happens on shared tables and walls, for groups rather than one person at a screen.', href: 'https://dynamicland.org' },
      { title: 'Gesturing makes learning last', by: 'Susan Wagner Cook, Zachary Mitchell & Susan Goldin-Meadow', year: '2007', note: 'Children who gestured while learning a new idea kept it longer than children who only talked. Lumen asks whether the same holds when the gestures also move the model.' },
      { title: 'Creating joint representations of collaborative problem solving with multi-touch technology', by: 'Emma Mercier & Steve Higgins', year: '2014', note: 'Groups at a shared multi-touch table used it to hold joint attention on the same thing, the effect Lumen depends on.' },
    ],
    credits: [
      { name: 'Nish', role: 'concept, design & development' },
      { name: 'BodyParts3D, DBCLS', role: 'brain anatomy data (CC BY 4.0)' },
    ],
    meta: [
      { label: 'Year', value: '2026' },
      { label: 'Type', value: 'Shared learning tool' },
      { label: 'Role', value: 'Concept, design & development' },
      { label: 'Setup', value: 'Browser, webcam & projector' },
    ],
    tags: ['Learning tools', 'Hand tracking', 'Voice interfaces', 'Real-time 3D', 'Computational drawing', 'Collaboration'],
    hero: {
      src: 'lumen/brain-partial.webp',
      alt: 'A 3D human brain drawn in fine cyan contour lines, with the frontal lobe, cerebellum and part of the temporal lobe filled in as solid, softly lit colour.',
      caption: 'Halfway through a session: the parts you have explored are solid, the rest is still a drawing.',
    },
    sections: [
      {
        heading: 'The question',
        paragraphs: [
          'A diagram in a textbook looks exactly the same before and after you understand it. Most learning tools are like that: they show the finished answer, beautifully rendered, and leave the understanding invisible.',
          'Lumen started from a simple question: what if a model showed what you have understood, instead of what is there? What if studying something were closer to drawing it, where the picture is unfinished until you have done the looking yourself?',
          'A fair objection: a good video can already take a brain apart, layer by layer. But taking things apart isn’t the point. A video plays one way, to one viewer, in someone else’s order. Lumen is built for the moment when two people stand at the same table, point at the same structure, say “this one”, disagree about it, and can both see which parts they have understood and which are still drawings.',
          'That changes what the tool is for. It isn’t a better way to show anatomy. It’s a shared surface where understanding becomes visible to both people at once, and where the gestures that operate the model (pointing, pulling a part out, holding it up) are the ones people already use to explain things to each other. Research on gesture suggests that moving your hands while you explain can help learning last. Whether that holds for gestures that also control a model is one of the things Lumen lets me test.',
        ],
      },
      {
        heading: 'Blueprint to specimen',
        paragraphs: [
          'Everything in Lumen speaks one visual language. What you haven’t explored yet is a blueprint: ink linework in a single colour, a crisp silhouette plus contour lines that trace the form like a survey map. What you have understood becomes a specimen: an opaque, softly lit object in its true colour, like something under museum lights.',
          'The drawing is the progress bar. There is no score in the corner telling you how far along you are. You can see it in the object itself, and so can the person next to you.',
          'Every part blends between the two looks with one shader value. The contour lines are computed per pixel, so they stay one pixel thick at any distance, the way a pen line would.',
        ],
        code: `// contour lines every 3.5 cm, one pixel thick
float level = vWorldPos.y / 0.035;
float d = abs(fract(level - 0.5) - 0.5);
float contour = 1.0 - min(d / fwidth(level), 1.0);
vec3 ghost = ink * (silhouette + contour * 0.5);

// 0 = drawing, 1 = specimen
float s = smoothstep(0.0, 1.0, uSolidity);
gl_FragColor = vec4(mix(ghost, color, s), mix(ghostAlpha, 1.0, s));`,
        figures: [
          {
            src: 'lumen/brain-blueprint.webp',
            alt: 'A human brain drawn entirely in fine cyan contour lines over a dark floor of small dots.',
            caption: 'Before: every part starts as a drawing.',
          },
          {
            src: 'lumen/brain-exploded.webp',
            alt: 'The brain pulled apart into about 25 floating structures. Some are solid colours, such as the lobes, amygdala and pons; the rest are still cyan linework.',
            caption: 'Exploded: inner structures you have looked at are solid, the rest wait.',
          },
        ],
      },
      {
        heading: 'Understanding as a material',
        paragraphs: [
          'A part fills in as you engage with it. Pointing at it, holding it, saying its name, asking about it, or pinning a note to it all add a little understanding. At 1.0 the part is fully solid, pulses once, and the status line says “Understood: Cerebellum”.',
          'The rates are deliberately simple and live in one place, so they can be tuned like any other design value. Engagement is also tracked per person, so at the end you can see who explored what.',
        ],
        code: `const ENGAGE = {
  pointing: 0.1,   // per second of pointing at it
  holding: 0.3,    // per second of holding or moving it
  named: 0.35,     // saying its name
  discussed: 0.15, // talking while pointing at it
  noted: 0.3,      // pinning a note to it
  asked: 0.3,      // asking a question about it
};`,
      },
      {
        heading: 'Talking a scene into being',
        paragraphs: [
          'You don’t open files in Lumen. You ask for things: “give me a human brain”, “build me a city with a river”, “make the buildings taller”, “a bit more”, “make it night”.',
          'Claude turns what you say into scene JSON, constrained by a schema and validated again on the server. For anything complex, Claude only chooses the numbers. Code draws every part. A city is a recipe of grid size, density, heights and a seed, and a generator lays out every block, road and tree.',
          'Edits change the scene in place instead of rebuilding it. The generator runs again, and the new parts are matched with the old ones by id: shared parts glide to their new size, new ones build, missing ones dissolve. Every building draws its randomness from its own seeded stream, so removing the park never moves a single tower.',
        ],
        code: `{ "id": "city", "type": "city",
  "params": { "gridSize": 5, "density": 0.75, "maxHeight": 24,
              "roads": true, "park": true, "river": true, "seed": 4217 } }`,
        figures: [
          {
            src: 'lumen/city.webp',
            alt: 'A see-through blueprint city of cyan wireframe towers on a gridded ground plate, with a river, roads and a green park, under a starry sky.',
            caption: '“Build me a city with a river”: blueprint linework, built by a generator from a few numbers.',
          },
        ],
      },
      {
        heading: 'Nothing appears instantly',
        paragraphs: [
          'Building is drawn, never popped in. Faint edges come first, then a glowing build line sweeps up and fills the shape. Every part has its own build style: scans that sweep upward, roads that draw along their length, moon orbits that draw around a circle, buildings that rise out of the ground from downtown outward.',
          'I think of this as giving the computer a hand. Watching something get drawn tells you how it is put together in a way a finished render can’t.',
        ],
      },
      {
        heading: 'Hands at the table',
        paragraphs: [
          'Turning on the camera puts you in the scene: the camera feed becomes the background and the holograms float over the room. MediaPipe tracks up to four hands, entirely in the browser. Video is never uploaded.',
          'My first version had a large gesture vocabulary: pinch to drag, twist to spin, two hands to scale, a fist to grip, an open palm to drop. Every extra gesture was another way to misread a hand. So I cut it back to three gestures: point, pinch and hold for one second, release. A ring fills around your reticle while you hold, so a quick or accidental pinch never moves anything.',
          'To tune it honestly I built a grab test into the app: it counts attempts, successful grabs, early releases and lost hands. Do twenty grabs, read the numbers, change one thing, repeat. That habit grew into Gesture Tape, a separate tool for recording hand tracking once and replaying it forever.',
        ],
      },
      {
        heading: 'Two people, one table',
        paragraphs: [
          'Studying is often social, but most screens are built for one person. Lumen is built for two people standing side by side in front of one camera, with the scene on a projector or a big screen.',
          'Hands are grouped into people by where they stand. Person A is cyan and person B is amber: their reticles, labels and hover cards carry their colour. Each person can hold their own part at the same time, and two-hand gestures only pair hands of the same person, so two people pinching at once never resize anything by accident.',
          'You can pin spoken notes to parts (“note on the hippocampus, check memory pathways”), and point and ask “what does this do?”. Claude answers like a tutor in two or three sentences, on a card beside the part. It knows what you have already understood, so answers build on it.',
        ],
      },
      {
        heading: 'Subjects anyone could add',
        paragraphs: [
          'A subject is anything you study part by part, written as a single manifest file: its parts, what each does, how it builds, and how it moves. Study mode, notes, hover cards, grabbing and saving come for free.',
          'The brain is real anatomy: 25 structures built from the BodyParts3D database (© DBCLS, CC BY 4.0), oriented from the data itself and simplified for the web. The solar system orbits at true relative speeds, lit from the sun’s real position. One button lines the planets up at their true relative sizes, and the sun becomes a glowing wall.',
        ],
        figures: [
          {
            src: 'lumen/solar-orbits.webp',
            alt: 'The solar system seen from above at an angle: a glowing sun, thin orbit lines, and planets, some solid and some still drawn as cyan linework.',
            caption: 'Orbits at real relative speeds: one Earth year takes 24 seconds.',
          },
          {
            src: 'lumen/solar-lineup.webp',
            alt: 'Planets in a row at true relative size beside a huge orange curve of the sun. Jupiter is half drawn, Saturn is solid, and Uranus and Neptune are still cyan linework.',
            caption: 'Line up planets: true sizes, and Jupiter only half understood.',
          },
        ],
      },
      {
        heading: 'The model is the summary',
        paragraphs: [
          'When you end a session, a summary slides in beside the model, and the model itself is part of it: what you understood is solid, the rest is still a ghost. Claude writes a short recap of what you focused on and what to explore next, and the panel shows who explored what, every note, and a Markdown recap to download.',
          'Only part names, percentages and note text are sent for the recap. No images leave the browser.',
        ],
      },
      {
        heading: 'What I learned',
        paragraphs: [
          'Reliability is a creative constraint. Cutting the gestures down to three made the interaction feel calmer and more trustworthy than any clever gesture did. A tool you have to fight is not a tool you can think with.',
          'Let the model choose, let code draw. A language model is good at understanding what you mean, not at placing two hundred buildings consistently. Asking it for a handful of meaningful numbers, and letting a generator do the drawing, makes scenes that are consistent, editable and reproducible.',
          'A visual language can carry the whole interface. Once “drawing” meant “not yet” and “solid” meant “understood”, I could remove progress bars, badges and most of the text.',
        ],
      },
      {
        heading: 'What’s next',
        paragraphs: [
          'The first test I want to run is a simple comparison. Pairs study the same brain structures, half with a video of the exploded brain and half with Lumen, then each person explains three structures to someone new. Counting how often pairs point, how much they talk to each other and what they get right would show whether sharing the table changes how people learn, or only how it feels.',
          'The questions I want to keep working on are about drawing and learning. What if you could draw a subject into Lumen yourself, sketching the parts by hand before the computer fills them in? Can the blueprint record how a group came to understand something, as a drawing that grows over a session? And what happens when learners write their own subjects, so making the model is part of studying it?',
          'I want to keep building tools where the computer is a collaborator at the table: one that draws with you, shows its working, and makes understanding something you can see and share.',
        ],
      },
    ],
    tech: ['JavaScript', 'three.js', 'GLSL shaders', 'MediaPipe Tasks Vision', 'Web Speech API', 'Claude API (structured outputs)', 'Node + Express', 'Ajv', 'glTF + meshoptimizer', 'BodyParts3D'],
  },
};

const unbots: Body = {
  slug: 'unbots',
  title: 'unBots',
  tagline: 'A website that asks you to slow down',
  blurb:
    'An interactive, scroll-driven story for five ceramic robots who quit their jobs. Built in the browser with three.js, it is a website designed to do the opposite of what websites usually do: slow you down.',
  cover: 'covers/unbots.webp',
  caseStudy: {
    summary: {
      question: 'Can a website, the medium most tuned for distraction, make someone slower and calmer?',
      built: 'The experience design and the three.js build: the single camera journey, the stroke-drawing shaders, both ways to meet the robots, generated sound, and the performance work.',
    },
    related: [
      { title: 'Designing Calm Technology', by: 'Mark Weiser & John Seely Brown', year: '1995', note: 'Technology that informs without demanding attention.' },
      { title: 'Slow Technology', by: 'Lars Hallnäs & Johan Redström', year: '2001', note: 'Design for reflection and taking time, rather than for efficiency.' },
    ],
    // TODO(Nish): add a credits list naming collaborators and the brand, and what each person did, before this goes live.
    meta: [
      { label: 'Year', value: '2026' },
      { label: 'Type', value: 'Interactive web story' },
      { label: 'Role', value: 'UX design & creative technology' },
      { label: 'Platform', value: 'Web, desktop & mobile' },
    ],
    tags: ['Experience design', 'Scrollytelling', 'Real-time 3D', 'Interaction design', 'Calm technology'],
    links: [{ label: 'Visit the live site', href: 'https://beautiful-tapioca-f6fbc4.netlify.app/' }],
    hero: {
      src: 'unbots/logo.webp',
      alt: 'Five white ceramic robots with black dot and stripe patterns stand in a row in a sunny 3D garden, under a large 3D unBots wordmark.',
      caption: 'Juno, Felix, Jasper, Marvin and Mylo in the garden where the story ends.',
    },
    sections: [
      {
        heading: 'The question',
        paragraphs: [
          'Most interfaces compete for attention. They reward speed, streaks and scrolling. The unBots are ceramic fidget companions made as a small rebellion against that: hand-sized robots with dots to press, lines to trace and clay balls inside that rattle when you shake them. Their whole message is “pause, breathe, and remember you are not a machine.”',
          'That gave me a design problem I find interesting: can a website, the medium most tuned for distraction, make someone slower and calmer? And can a screen carry some of the feeling of an object you hold in your hand?',
        ],
      },
      {
        heading: 'The brief',
        paragraphs: [
          'The brand came with a fixed script: eight beats of narration about robots who stumble into sentience and walk away from their jobs. Juno, a robot chef, burned out and became a full-time duck feeder. The visuals were open. The audience was burnt-out knowledge workers, people with three habit-tracking apps who hate all of them.',
          'I turned the brief into three design principles. Slow on purpose: motion moves at the pace of a breath, and nothing interrupts the reader. Every surface could be picked up: the whole world is glazed ceramic, so the site feels made, not rendered. One idea per screen: the story is a sequence, never a dashboard.',
        ],
      },
      {
        heading: 'Prototyping toward a direction',
        paragraphs: [
          'I started in February 2026 with a React Three Fiber prototype, then explored sound-garden and paper-style versions. When I rebuilt the site in August, I tried seven different openings: sprite clouds, a WebGL cloud layer, a shader sky, a retro ceramic sky and painted versions, each kept behind a switch so I could compare them side by side in the real page.',
          'The biggest change was structural. The brief described separate scenes joined by colour-flood transitions. But every cut is an interruption, the very thing the site argues against. So I replaced the scenes with one continuous camera journey: down from the sky, through a tunnel, and out into a garden, with no hard transitions at all.',
        ],
      },
      {
        heading: 'The journey',
        paragraphs: [
          'Landing. A painted solarpunk city floats above a sea of 3D clouds, and the narration settles in ceramic type, one line at a time. The page holds until the last line, “you are not a machine”, has been seen.',
          'The tunnel. Scrolling sinks you through the clouds into a ring tunnel built like a greenhouse lab. The narration about productivity and hustle arrives phrase by phrase. On “stopped?” the page itself crumples into a ball and drops into a bin: the moment the robots quit, made physical.',
        ],
        figures: [
          {
            src: 'unbots/landing.webp',
            alt: 'A pastel city of towers above soft 3D clouds, with the word Pause in the centre.',
            caption: 'Landing: a calm sky, one line at a time.',
          },
          {
            src: 'unbots/tunnel.webp',
            alt: 'Looking down a tunnel of glazed ceramic rings with the words: in a world where you are valued based on your.',
            caption: 'The tunnel: narration about hustle, set in rings of glaze.',
          },
          {
            src: 'unbots/stopped.webp',
            alt: 'The word stopped? in large red type while the page begins to peel and crumple from the corner.',
            caption: '“stopped?”: the page crumples like paper.',
          },
          {
            src: 'unbots/garden-grows.webp',
            alt: 'A meadow and a path, with young bare trees still growing.',
            caption: 'The garden grows up out of the blank page.',
          },
        ],
      },
      {
        heading: 'Markings that become bodies',
        paragraphs: [
          'The tactile details are what make the physical unBots special: Juno’s stripes, Felix’s dots, Mylo’s wavy lines. So I made those details the start of each character’s reveal. On the empty white page, each Unbot’s own black markings draw themselves stroke by stroke. Then the garden grows up around them, and each body grows out from its markings.',
          'Technically, the markings are split from each model when it loads. A custom shader gives every stroke an order and a length so it can be drawn like ink, and only the faces turned towards the camera are kept so patterns that wrap round a body never double up.',
        ],
        code: `float strokeAt = clamp((uDraw - vOrder * (1.0 - uDur)) / uDur, 0.0, 1.0);
if (strokeAt <= 0.0 || vAlong > strokeAt * 1.02) discard;`,
        figures: [
          {
            src: 'unbots/unbots-row.webp',
            alt: 'The five Unbots standing in a row in the garden, each with its own pattern of dots or stripes.',
            caption: 'Each body grows out of its own pattern.',
          },
        ],
      },
      {
        heading: 'Two ways to meet them',
        paragraphs: [
          'After the reveal, the camera rises to show the whole garden and offers a choice. People slow down in different ways, so I designed two.',
          'Explore the garden is a guided story. Each scroll moves to the next Unbot doing its new, gentler thing: Juno feeds the ducks, Felix naps, Jasper runs a book club with real turning pages, Marvin wanders and Mylo reminds you to drink water. Each stop opens a “Meet” board with the character’s story and how to use them.',
          'Enter the Unbots world is a small game. You fly a ceramic drone around the garden with the keyboard, a click on the ground, or a drag pad on touch screens. Unbots speak when you come near, a tracker fills in as you meet all five, and the world responds with petals, bending grass and trees that turn see-through when you fly behind them.',
        ],
        figures: [
          {
            src: 'unbots/choice.webp',
            alt: 'An overhead view of the garden with a pond, house and paths, and the line: Reminding them that they’re not machine after all.',
            caption: 'The garden from above, just before the choice.',
          },
          {
            src: 'unbots/meet-juno.webp',
            alt: 'Juno stands by a pond feeding ducks, next to a Meet Juno card with Juno’s story.',
            caption: 'Meet Juno, the duck feeder.',
          },
          {
            src: 'unbots/meet-jasper.webp',
            alt: 'Jasper and other small robots sit around a tree stump reading, next to a Meet Jasper card.',
            caption: 'Jasper’s book club.',
          },
          {
            src: 'unbots/drone.webp',
            alt: 'Seen from above, a small drone hovers over the grass in front of the five Unbots and the unBots wordmark.',
            caption: 'Game mode: fly the drone and meet all five.',
          },
        ],
      },
      {
        heading: 'Designing the interaction',
        paragraphs: [
          'Pitstops instead of free scrolling. Scroll-driven sites often race past their best moments. The garden story moves in deliberate steps: one gesture plays to the next stop, and a short guard stops trackpad momentum from skipping ahead. Going back works the same way.',
          'Things you can touch. The cursor is a tiny drone. Props in the tunnel glow under the pointer so they read as pressable. Unbots talk when hovered or tapped. These small replies make the world feel alive without asking anything of you.',
          'Calm by default. Sound is generated in the browser (rotors, chimes, wind, birds at day, crickets at night) and stays off until you turn it on. A night theme turns the whole site bioluminescent. The site respects reduced-motion settings, can be stepped through with the keyboard, and keeps every board as real HTML text for screen readers.',
        ],
      },
      {
        heading: 'Calm can’t stutter',
        paragraphs: [
          'A slow, peaceful experience falls apart the moment it drops a frame, so performance became a design requirement. I set the target as the machine I built it on: a laptop with Intel integrated graphics, plus a throttled phone.',
          'Measuring real GPU cost found the culprits. One glass-like material was making three.js draw the whole scene twice, and removing it took the pond frame from about 67 ms to 23 ms. Replacing heavy ring faces with slim ceramic ribs and a cheap glass shader brought the tunnel to about 21–24 ms. Every shader is compiled behind the loading screen so nothing hitches mid-story. A warm-up step that took about 14 seconds on a throttled phone was rebuilt to compile each distinct look only once, and the long build is broken into small slices so the page stays responsive while it loads.',
        ],
      },
      {
        heading: 'From Blender to the browser',
        paragraphs: [
          'The characters and garden are modelled in Blender. Scripts export the garden and its grass and flower placements, round off the hard edges so everything reads as a glazed toy, and compress the models for the web. A headless browser script captures frames and camera positions before and after a refactor, so I can prove a change didn’t alter the story.',
        ],
      },
      {
        heading: 'What I learned',
        paragraphs: [
          'Sometimes the best design choice is to break the brand book. The guidelines asked for separate scenes, one typeface and a ground that was never white. The build changed all three, because in the real page they worked against the calm the brand was asking for. I documented each change so the team could see why.',
          'Pace is a material. Timing, waiting and silence shaped the experience as much as colour or type. Making the site slower took more engineering than making it fast.',
        ],
      },
      {
        heading: 'What’s next',
        paragraphs: [
          'The part I most want to explore is the link between the object and the screen. What if shaking a real Unbot changed the garden, or the site could hear its rattle? Can a physical companion and a digital space share one calm rhythm? And can we measure whether an interface like this helps people feel calmer, rather than just assuming it does? These are the questions I want to keep working on.',
        ],
      },
    ],
    tech: ['TypeScript', 'three.js', 'GLSL shaders', 'GSAP', 'Lenis', 'Web Audio', 'Blender + Python', 'glTF + meshopt', 'Puppeteer', 'Netlify'],
  },
};

const voxel: Body = {
  slug: 'voxel',
  title: 'Voxel',
  tagline: 'Learn 3D in an hour, then use any tool',
  blurb:
    'An hour-long rite of passage into 3D. You shape one object across 14 short lessons in the browser, building it, lighting it and making it move, and leave with the words and gestures that Blender, Spline, three.js and After Effects all assume you already know.',
  cover: 'covers/voxel.webp',
  caseStudy: {
    summary: {
      question: 'What does a beginner need to know before any 3D tool, so that every tool’s tutorials finally make sense?',
      built: 'The curriculum, the interaction design and the full app: a checklist engine that notices what you did, live code and prompt mirrors, and the clay interface.',
    },
    related: [
      { title: 'Mindstorms', by: 'Seymour Papert', year: '1980', note: 'Constructionism: people learn best by building something they care about.' },
      { title: 'Learnable Programming', by: 'Bret Victor', year: '2012', note: 'Show the state and make every change visible at once. Voxel’s live code mirror follows this idea.', href: 'http://worrydream.com/LearnableProgramming/' },
    ],
    credits: [
      { name: 'Nish', role: 'concept, design & development' },
    ],
    meta: [
      { label: 'Year', value: '2026' },
      { label: 'Type', value: 'Learning tool' },
      { label: 'Role', value: 'Concept, design & development' },
      { label: 'Platform', value: 'Browser, nothing to install' },
    ],
    tags: ['Learning tools', 'Real-time 3D', 'Interaction design', 'Constructionism', 'AI literacy'],
    hero: {
      src: 'voxel/material.webp',
      alt: 'The Voxel interface: a glazed sage-green sphere in a soft photo studio, a lesson list on the left showing the Material & PBR checklist, and term-first controls for Colour, Roughness and Metalness on the right.',
      caption: 'Lesson 3, Material & PBR: the checklist ticks itself as you drag, and a note explains what just happened.',
    },
    sections: [
      {
        heading: 'The question',
        paragraphs: [
          'Opening a 3D app for the first time feels like being handed the controls of a spaceship. Every tool teaches its own buttons, so beginners learn one program’s menus and find that none of it carries over to the next. The ideas underneath are the same everywhere: a mesh, a material, a key light, a keyframe, an easing curve. Only the labels change.',
          'Voxel started from a question: what if there were a place you went before any 3D tool? One hour spent learning the shared vocabulary, by touching each idea instead of watching a video about it, so that afterwards any tool’s tutorials finally make sense.',
        ],
      },
      {
        heading: 'One object, the whole way',
        paragraphs: [
          'There is only ever one object on screen, from the first second to the last. Lessons are not pages. They are layers of scaffolding over the same canvas, so making progress means new controls appear, never that you move somewhere else. You never face an empty scene.',
          'The 14 lessons come in two acts. The Object covers how it looks: scene, geometry, transform, material, textures, lighting, shadows and camera. The Motion covers how it moves: keyframes, easing, timing, stagger, springs and procedural motion. Every lesson is one more pass at the same object, so by the end you have built a lit, animated thing that is yours.',
        ],
      },
      {
        heading: 'Teach the word other tools use',
        paragraphs: [
          'I wrote one test that every lesson has to pass: when the learner meets this idea in Blender, Spline or three.js, will they recognise it, or will Voxel’s version confuse them?',
          'That test changed the labels. An early version used friendly questions, such as “How rough is the surface?” They read well, but someone who only ever saw them still couldn’t follow a Blender tutorial. Now the real term always comes first, with a short plain-language note and the exact property name: Roughness (matte ↔ glossy) · roughness. Each lesson also points at where the same control lives in other tools, and the rule is that anything that exists only for Voxel’s own interface is labelled as ours or cut.',
          'The time budget is a hard limit, not a goal: under an hour in total, about four minutes a lesson. A lesson only keeps its place if its idea carries real weight in other tools. When a lesson runs long, I cut checklist items, never the idea.',
        ],
      },
      {
        heading: 'Done is a state, not a quiz',
        paragraphs: [
          'Nothing in Voxel is ticked by hand, and there are no quizzes. Each checklist item is a state the object has to reach, and the app notices when you get there. “Take it from matte to glossy” fills up as the range of roughness you have tried grows. It completes only once you have felt both ends.',
          'If you stall, a hint appears after about fifteen seconds, then a more specific one. Every change also brings up a short “what just happened” note beside the object, which explains the idea at the exact moment you see it.',
        ],
        code: `{
  label: 'Take it from matte to glossy',
  // fills as the learner explores the range, not the end value
  progress: (ctx) => {
    const s = ctx.stats.roughness;
    return s ? clamp((s.max - s.min) / 0.6) : 0;
  },
  hint: 'Drag Roughness down toward 0, then back up.',
}`,
      },
      {
        heading: 'Learning by taking away',
        paragraphs: [
          'Some ideas are easier to see when they go missing. In the first version, the lighting lesson started in a grey void and you added lights one by one. Now the object is lit by a full studio rig from the very first lesson, and the Lighting lesson asks you to switch each light off and watch what leaves with it. One item asks you to take the scene all the way to black, because nothing is visible without light, and you only really believe that once you have watched it happen.',
          'The same idea runs through the course. Shadows start with visible acne stripes for you to fix. The Geometry lesson asks you to drop the subdivision and turn on wireframe, to see that every smooth surface is really a pile of flat triangles.',
        ],
        figures: [
          {
            src: 'voxel/geometry.webp',
            alt: 'A low-poly sphere drawn as a pale wireframe of triangles, with a note explaining vertices, edges and faces, and Geometry controls for Subdivision, Wireframe and Flat Shading.',
            caption: 'Geometry: drop the subdivision, turn on wireframe, see the triangles.',
          },
          {
            src: 'voxel/lighting.webp',
            alt: 'The glazed sphere with a card listing what is lighting it: a key light, an ambient fill and an environment map, beside a dark “kill the lights” button.',
            caption: 'Lighting: three lights were on from the start. Switch them off to find out what each did.',
          },
        ],
      },
      {
        heading: 'Code and prompts that write themselves',
        paragraphs: [
          'Next to the controls are two mirrors. The Code tab shows the real React Three Fiber code for your object, but only the properties you have actually touched, and it flashes when you change one. You watch every line that matters get written by your own hands, without a wall of setup code.',
          'The Prompt tab writes the same scene as an instruction for an AI, with the words you have learned highlighted. People increasingly make 3D by describing it to a model, and a description is only as precise as the vocabulary behind it. “Make it shinier” is a guess. “Lower roughness to 0.2 and add a clearcoat” is an instruction, and after Voxel you know exactly what it asks for.',
        ],
        figures: [
          {
            src: 'voxel/code.webp',
            alt: 'The Code tab showing a short mesh with sphereGeometry and meshPhysicalMaterial, with color, roughness and clearcoat lines, each with a plain-language comment.',
            caption: 'The code mirror: only what you touched, each line with what it means.',
          },
          {
            src: 'voxel/prompt.webp',
            alt: 'The Prompt tab showing a one-paragraph instruction to build the scene, with technical terms like MeshPhysicalMaterial, roughness, clearcoat and FOV highlighted.',
            caption: 'The prompt mirror: the highlighted words are the vocabulary you have earned.',
          },
        ],
      },
      {
        heading: 'Motion, ending in the render loop',
        paragraphs: [
          'The Motion act opens with keyframes, because that is what “animation” means to almost everyone, and it works the same way in Blender, After Effects, Spline and Unity: a value at a moment, and the computer fills in the frames between. A timeline appears under the stage, with a playhead to scrub and diamonds for keyframes.',
          'Easing is the turning point, the moment motion stops looking mechanical, so its lesson draws the curve live beside the object. Then springs: motion with weight that overshoots and settles, set by stiffness and damping instead of a duration.',
          'The render loop, the function that runs every frame, is deliberately not taught at the start. Blender and Spline have no equivalent you build yourself, and nothing in the first lesson would let you see it. So it comes at the very end, as the reveal under everything else: the timeline, the easing and the spring were all one function running sixty times a second.',
        ],
        figures: [
          {
            src: 'voxel/easing.webp',
            alt: 'The Easing lesson: a timeline at the bottom with two keyframe diamonds, and an easing picker with a curve that overshoots its target.',
            caption: 'Easing: the same curve as CSS timing, After Effects’ graph editor and Blender’s F-curves.',
          },
        ],
      },
      {
        heading: 'An honest ending',
        paragraphs: [
          'Finishing the course opens a free sandbox with every control at once, and two recipes to try, Clayground and Low Poly. Each recipe is a short list of settings that produce a look, built only from knobs you already know.',
          'Those looks used to sit at the start. Learners picked a style (ceramic, cyberpunk or low poly) before the first lesson, and each style had its own targets. I cut that. A complete beginner doesn’t yet know what “cyberpunk” needs, so the choice came too early, and the styles kept pulling attention away from the ideas. Now there is one path in, and looks come after you have the words to build them.',
          'The ending also tells the truth. Voxel is an on-ramp, not a school. The last screen says so, and names real next steps (lighting and colour theory, custom shaders, importing your own models) instead of telling anyone they have mastered 3D.',
        ],
        figures: [
          {
            src: 'voxel/graduation.webp',
            alt: 'A graduation card over the blurred interface: “You built an animated 3D object on the web.” It says this was an on-ramp, not the whole of 3D, and lists next steps: lighting and colour theory, custom shaders and importing your own models.',
            caption: 'Graduation: an on-ramp, not the whole of 3D, with honest next steps.',
          },
        ],
      },
      {
        heading: 'An interface made of clay',
        paragraphs: [
          'The interface is styled like soft clay, the material a beginner first shapes, so the tool feels made rather than technical. Panels float over a warm photo studio, and switching between Properties, Code and Prompt turns the panel like a clay block, revealing the next face. The motion is real 3D in CSS, but once the turn finishes the panel goes back to an ordinary flat page, so every button and slider stays reliable to click.',
        ],
      },
      {
        heading: 'What I learned',
        paragraphs: [
          'Friendly is not the same as accessible. Plain-language labels felt kinder, but they left people stranded the moment they opened a real tool. What makes a tool accessible is the real word, explained.',
          'Constraints make a curriculum. The one-hour budget forced every lesson to justify itself, and most of my best changes were cuts: the style tracks, a planned scroll-animation lesson, checklist items that tested reading instead of doing.',
          'A learner should cause every important moment. The lights going out, the triangles showing through, the code appearing: each one lands because the learner did it, not because the app showed it.',
        ],
      },
      {
        heading: 'What’s next',
        paragraphs: [
          'The biggest open question is whether it works the way I believe it does. Does an hour in Voxel make someone measurably faster and less anxious the first time they open Blender or Spline? I want to test that directly, with a short task in a real tool before and after.',
          'I also want to build the mode the spec calls Build: you describe what you want, and instead of generating it, Voxel turns the description into a plan made of simple shapes and walks you through building it yourself. If AI can make 3D for us, what does someone need to know to direct it well, and can learning that vocabulary be the thing that keeps people creative rather than replaced?',
          'Like Lumen, Voxel is part of a question I keep returning to: how can a tool make understanding something you can see, by letting you build it yourself?',
        ],
      },
    ],
    tech: ['TypeScript', 'React', 'React Three Fiber + drei', 'three.js', 'Zustand', 'GSAP', 'react-spring', 'Framer Motion', 'Shiki', 'Tailwind CSS', 'Playwright'],
  },
};

export const galaxies: Galaxy[] = [
  {
    id: 'work',
    name: 'Work',
    tagline: 'Client & studio projects',
    hue: '#F2B36B',
    bodies: [lumen, unbots, voxel],
  },
  {
    id: 'play',
    name: 'Play',
    tagline: 'Experiments & side quests',
    hue: '#7ED6BC',
    bodies: [gestureTape, cosmicSyntax, gestureOfControl, spatialCanvas],
  },
  {
    id: 'about',
    name: 'About',
    tagline: 'The human behind the signal',
    hue: '#C4AEF5',
    bodies: [
      { slug: 'bio', title: 'Bio', blurb: 'Who I am.' },
      { slug: 'skills', title: 'Skills', blurb: 'What I work with.' },
      { slug: 'experience', title: 'Experience', blurb: 'Where I have been.' },
      { slug: 'resume', title: 'Resume', blurb: 'The paper trail.' },
      { slug: 'contact', title: 'Contact', blurb: 'Open a channel.' },
    ],
  },
];

export const findGalaxy = (id: string | null) => galaxies.find((g) => g.id === id);
