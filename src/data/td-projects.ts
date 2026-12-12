import type { Body } from './galaxies';

/**
 * The three TouchDesigner projects brought over from the previous nishdesign.space.
 * Their images live in public/old-site/ (copied from the old site's assets).
 */

export const cosmicSyntax: Body = {
  slug: 'cosmic-syntax',
  title: 'Cosmic Syntax',
  tagline: 'NASA imagery as evolving particle systems',
  blurb:
    'An audiovisual experiment that transforms NASA space imagery into evolving particle systems, exploring data as emotion.',
  caseStudy: {
    summary: {
      question: 'Can scientific data be felt rather than read?',
      built: 'The whole TouchDesigner network: images to points, a feedback flow field, particle trails, box instancing and the render setup.',
    },
    related: [
      { title: 'Machine Hallucinations', by: 'Refik Anadol', year: '2019', note: 'Large-scale data paintings built from huge image archives.' },
    ],
    credits: [
      { name: 'Nish', role: 'concept, design & development' },
      { name: 'NASA', role: 'source imagery' },
    ],
    meta: [
      { label: 'Type', value: 'Audiovisual experiment' },
      { label: 'Role', value: 'Concept, design & development' },
    ],
    tags: ['TouchDesigner', 'Generative audio', 'Particle systems', 'Data as emotion'],
    video: { youtube: '4qnjY9j_2A0', title: 'Cosmic Syntax' },
    sections: [
      {
        heading: 'Concept',
        paragraphs: [
          'Have you ever wondered what it would be like to watch the cosmos unfold right in front of you and feel its vastness wash over you?',
          'This piece turns scientific archives into an immersive emotional experience: a bridge between data and wonder.',
        ],
      },
      {
        heading: 'The why',
        paragraphs: [
          'Space data is humanity’s most objective record of the unknown. I used it not as documentation but as emotional texture, a way to visualise the boundary between chaos and order.',
        ],
      },
      {
        heading: 'Process',
        paragraphs: [
          'I started by loading the images into a folder via a Folder DAT and referencing them in a Movie File In TOP, with an LFO or counter driving the image index so the source cycles over time.',
          'I ran the TOP through a TOP-to-CHOP/POP setup to convert the image into points, then pushed those points through a feedback loop with Noise and Transform so their colour and position slowly drift like a flow field. After that, I used a Texture 3D together with a Time Machine TOP to store the evolving frames and create a smooth temporal blend, so the visuals morph gradually instead of snapping between images.',
        ],
        figures: [
          {
            src: 'old-site/cosmic-syntax-process-Qp0n0qkE.png',
            alt: 'TouchDesigner node graph showing the image processing pipeline',
            natural: true,
          },
          {
            src: 'old-site/cosmic-syntax-process-2-B458s1-7.png',
            alt: 'TouchDesigner full node graph showing the complete processing pipeline',
            natural: true,
          },
        ],
      },
      {
        heading: 'Feedback, motion and trails',
        paragraphs: [
          'I kept the feedback gain extremely low (around 0.01) and used Math/Mix TOPs to blend between the fresh frame and the feedback output, letting me fine-tune how much of the original structure and colour is preserved each frame.',
          'To create a slow-motion drift, I animated the noise transforms over time using 4D Translate offsets, and adjusted amplitude and mix to control how abstract or recognisable the image stays. I also duplicated the point cloud before instancing, thinned it with a randomly-based Delete SOP, sent it through a Trail SOP, and rendered it with a Point Sprite MAT to produce glowing particle trails that follow the main flow field.',
        ],
      },
      {
        heading: 'Instancing 3D boxes from the field',
        paragraphs: [
          'I generated a Box SOP and replicated it across the POP/TOP-derived point positions using a Copy SOP or GEO instancing. Then I fed the colour attributes from the feedback system into the instancing pipeline, using one of the channels to drive scale so each box stretches based on colour or intensity.',
          'I also linked colour to rotation by creating rotation attributes with a global multiplier, enabling “template rotate to vector”, and adding noise-driven variation so the boxes move with a more natural, organic feel.',
        ],
        figures: [
          {
            src: 'old-site/cosmic-syntax-render-C1IgzwtR.png',
            alt: 'TouchDesigner render pipeline showing camera viewport and output',
            natural: true,
          },
          {
            src: 'old-site/cosmic-syntax-lights-Cq4GdpP-.png',
            alt: 'TouchDesigner lights and texture setup with PBR and environment',
            natural: true,
          },
          {
            src: 'old-site/cosmic-syntax-frame-CLJNvd49.png',
            alt: 'TouchDesigner frame setup with box geometry',
            natural: true,
          },
        ],
      },
      {
        heading: 'Framing and constraining the volume',
        paragraphs: [
          'I created a Box SOP, switched normals to primitive, then used a Delete SOP with primitive attributes to remove one face so it acts like an open front frame around the particles. A Limit SOP (clamp mode) constrains particle positions within the box volume so the field doesn’t bleed outside.',
        ],
      },
      {
        heading: '3D rendering and environment',
        paragraphs: [
          'I put the instanced box setup inside a GEO COMP and built a full render pipeline around it: a Render TOP, Camera COMP, PBR material and a few lights, plus an Environment Light driven by noise and an HDR map. I adjusted metallic and roughness values until the look matched the style I wanted.',
          'For the scene, I added a large HDR-textured sphere around the whole setup to create an immersive environment, and placed a scaled landscape mesh beneath or behind the box to give the composition visual grounding.',
        ],
      },
      {
        heading: 'Learnings',
        paragraphs: [
          'Working with image datasets shifted my thinking about data from something to be displayed to something to be interpreted. The dataset shaped the visual language of the system, influencing mood and rhythm without explicit numerical representation.',
        ],
      },
      {
        heading: 'Next steps',
        paragraphs: [
          'Cosmic Syntax is an early step toward exploring immersive environments as emotional interfaces. I see this work evolving into room-scale installations where generative visuals respond subtly to human presence and time.',
          'While the system creates rich visual motion, it lacks intentional interaction. In future iterations, I would explore how presence, movement, or other gestures could shape the environment more directly.',
        ],
      },
    ],
    tech: ['TouchDesigner', 'POPs & SOPs', 'Feedback TOPs', 'GEO instancing', 'PBR rendering', 'NASA image archives'],
  },
};

export const gestureOfControl: Body = {
  slug: 'gesture-of-control',
  title: 'Gesture of Control',
  tagline: 'Hand gestures shaping visuals and sound in real time',
  blurb:
    'An interactive audiovisual experiment where hand gestures control visual form and sound in real time, exploring motion as a primary interface.',
  caseStudy: {
    summary: {
      question: 'What happens when the body, not a button, is the interface?',
      built: 'Starting from a hand-tracking tutorial, my own gesture mappings, state switching, visuals and sound in TouchDesigner.',
    },
    related: [
      { title: 'Videoplace', by: 'Myron Krueger', year: '1970s–80s', note: 'Early room-scale work where the body itself was the input.' },
    ],
    credits: [
      { name: 'Nish', role: 'concept, design & development' },
    ],
    // TODO(Nish): credit the tutorial this started from (author and link).
    meta: [
      { label: 'Type', value: 'Interactive audiovisual piece' },
      { label: 'Role', value: 'Concept, design & development' },
    ],
    tags: ['Hand tracking', 'TouchDesigner', 'Interactive', 'Ambient interfaces'],
    video: { youtube: 'gEsw4Q_oI6k', title: 'Gesture of Control' },
    sections: [
      {
        heading: 'Concept',
        paragraphs: [
          'We live in a world where technology keeps getting smarter, but we still interact with it through clicks, taps and screens. I wanted to explore what happens when the human body itself becomes the interface.',
          'Gesture of Control is an interactive piece where the entire artwork responds to subtle hand movements. Rotate your hand, and the visual world rotates with it, like turning a cosmic object in your palm. Bring your thumb and index finger closer, and the image sharpens and gains structure. Pull them apart, and the visuals break down into noise and abstraction.',
          'Small changes in your movement reshape what you see. Control isn’t a button. It’s a gesture. Clarity isn’t fixed. It’s something you tune.',
        ],
      },
      {
        heading: 'The why',
        paragraphs: [
          'Ambient experiences operate differently from traditional interactive systems. Rather than demanding attention, they respond quietly to presence, motion and behaviour. This shift matters because it allows digital systems to exist within a space without turning it into a screen or a task.',
          'Framing this work through an ambient lens helped reimagine interaction as something continuous and peripheral, where meaning emerges over time through movement and sound rather than explicit inputs. The goal is not control, but attunement between the person and the environment.',
        ],
      },
      {
        heading: 'The process',
        paragraphs: [
          'The project began by integrating the MediaPipe hand-tracking plugin to capture real-time hand and finger movement. This provided continuous positional data for each finger, which became the primary input for controlling the visuals.',
          'A Hold CHOP was used to stabilise and map finger motion into usable control signals. Finger pinching was mapped to control the amount of visual dithering, while the rotational relationship between the thumb and finger was used to drive rotation of the composition. This allowed small, intentional gestures to produce clear visual changes.',
          'To keep interactions precise and predictable, a Clamp Math CHOP constrained the range of finger movement. These limits defined when and how visual states could change, preventing accidental triggers and ensuring consistent behaviour across gestures.',
          'Finally, Select CHOPs were used to isolate key finger values, including rotation and dithering parameters. These values were sent to an on-screen overlay, creating visible pointers on the fingers and displaying live control data in the camera feed. This made it easier to debug interactions and treat the body itself as a visible interface.',
        ],
        figures: [
          {
            src: 'old-site/gesture-of-control-process-IUz7t11d.png',
            alt: 'MediaPipe hand-tracking setup in TouchDesigner',
            natural: true,
          },
        ],
      },
      {
        heading: 'Gesture control setup',
        paragraphs: [
          'To generate a dynamic field of motion, I combined multiple geometric forms and used a Sprinkle TOP to create a scattered swarm of shapes. This output was routed through a Switch CHOP, allowing the system to transition between different visual states.',
          'The Switch CHOP was driven by hand-rotation data from the MediaPipe hand-tracking setup. When a rotational threshold was reached, the system triggered a state change, causing the shapes to scatter in response to the gesture. This created a direct link between physical hand movement and large-scale visual transformation, where a single rotation could shift the composition from order to dispersion.',
        ],
        figures: [
          {
            src: 'old-site/gesture-control-setup-QWGOD2hY.png',
            alt: 'Gesture control setup with Switch CHOP in TouchDesigner',
            natural: true,
          },
        ],
      },
      {
        heading: 'Texture and colours',
        paragraphs: [],
        figures: [
          {
            src: 'old-site/texture-and-colors-BLR4lLQD.png',
            alt: 'Texture and colour rendering pipeline in TouchDesigner',
            natural: true,
          },
        ],
        videos: [{ youtube: 'znhRJZWf_WA', title: 'Gesture of Control: texture and colour' }],
      },
      {
        heading: 'Constraints and limitations',
        paragraphs: [
          'The system is currently constrained by camera positioning, lighting conditions and the expressiveness of a single hand. The sonic mapping is intentionally minimal, leaving room for richer musical structure in future iterations.',
        ],
      },
      {
        heading: 'Learnings',
        paragraphs: [
          'This project began as a technical exploration guided by an existing tutorial and evolved through experimentation and iteration. Along the way, it highlighted how continuous gesture input can feel more expressive than traditional controls, how audio feedback significantly deepens a sense of interaction, and how practical constraints shape what is possible with hand tracking.',
          'The narrative around the work emerged as a way to communicate the experience rather than define it, reinforcing the idea that meaning can be layered onto systems through reflection and framing.',
        ],
      },
      {
        heading: 'Next steps',
        paragraphs: [
          'Future iterations of this project would move beyond expressive control toward more intentional, gesture-driven meaning.',
          'In an ambient spatial context, gestures and body movement could be used to shift environments, reveal hidden layers, or transition between visual and sonic states. A raised hand might invite clarity, a sweeping motion could dissolve structure, and sustained stillness could slow or quiet the space. Rather than reacting moment to moment, the environment would respond to presence, posture and intent.',
          'The long-term goal is to explore how spaces themselves can become responsive instruments, using gesture and motion to communicate meaning without relying on screens, menus or explicit instructions.',
        ],
      },
    ],
    tech: ['TouchDesigner', 'MediaPipe hand tracking', 'CHOPs', 'Sprinkle TOP', 'Generative audio'],
  },
};

export const spatialCanvas: Body = {
  slug: 'space-canvas',
  title: 'The Spatial Canvas',
  tagline: 'Drawing with gestures in an infinite digital space',
  blurb:
    'An experiment in gesture-first creation, and a step toward environments where the body becomes the primary interface for expression.',
  caseStudy: {
    summary: {
      question: 'Can gesture alone carry the whole act of drawing: marks, tools and starting over?',
      built: 'The gesture logic, depth-based pen-down, feedback brushes and watercolour look, in TouchDesigner.',
    },
    related: [
      { title: 'Yellowtail', by: 'Golan Levin', year: '1998', note: 'Gestural drawing where strokes keep moving after the hand lets go.' },
      { title: 'Tilt Brush', by: 'Google', year: '2016', note: 'Painting in 3D space with your hands in VR.' },
    ],
    credits: [
      { name: 'Nish', role: 'concept, design & development' },
    ],
    meta: [
      { label: 'Type', value: 'Interactive experiment' },
      { label: 'Role', value: 'Concept, design & development' },
    ],
    tags: ['Gesture tracking', 'Creative coding', 'Interactive', 'Spatial sketching'],
    video: { youtube: 'PkAJ8rfgfWE', title: 'The Spatial Canvas' },
    sections: [
      {
        heading: 'Concept',
        paragraphs: [
          'Using hand tracking as the only input, the piece turns simple gestures into creative intent. Pinching activates the cursor, allowing marks to be drawn directly in space. A thumbs-up switches between visual brushes, while raising a single finger clears the canvas, resetting the space for a new idea.',
          'The canvas itself is infinite and abstract. The visuals turn the canvas into an abstract water pattern and switch between a morning sky and a night sky, allowing the same gesture to produce very different outcomes. The work sits somewhere between drawing, choreography and spatial sketching.',
        ],
      },
      {
        heading: 'The process',
        paragraphs: [
          'Hand input is tracked using the MediaPipe plugin, which outputs real-time finger and gesture data as CHOP channels. Using a Select CHOP, I extract the pinch midpoint X/Y/Z and pinch distance values to define when drawing is active and how the brush behaves.',
          'These channels are remapped with Math CHOPs (clamp mode). The pinch midpoint controls the brush position across the canvas, while pinch distance dynamically adjusts brush size, allowing thickness to change naturally as the fingers move.',
          'The brush cursor is built with a Circle TOP set to the parent panel size, with its centre and radius driven directly by the remapped CHOP values. A secondary border-only Circle TOP acts as visual feedback, lighting up when the pinch crosses a “pen-down” threshold.',
          'This system treats gesture as a continuous input rather than a click, making drawing feel physical, expressive and responsive.',
          'In addition to drawing, gestures are used to control system state. A finger-pointing-up gesture is converted into a binary trigger using an Expression CHOP and routed to the Feedback COMP reset, allowing the canvas to be cleared with a single motion.',
          'Brush activation is depth-based. The pinch midpoint Z value is evaluated against a threshold to create a clear pen-up / pen-down state, so marks appear only when the hand enters a defined drawing zone.',
          'Continuous strokes are created using a Feedback COMP layered over the live camera feed, allowing brush marks to accumulate frame by frame. Brush styles are generated by multiplying the circular mask with different texture sources and switching between them using a thumbs-up gesture that increments a Count CHOP driving a Switch TOP.',
          'To soften the digital look, the feedback pipeline is processed with blur and subtle noise-based displacement, producing fluid, watercolour-like motion in the strokes.',
        ],
        figures: [
          {
            src: 'old-site/space-canvas-process-lH5t4UmG.png',
            alt: 'TouchDesigner hand-tracking node network showing MediaPipe integration',
            natural: true,
          },
          {
            src: 'old-site/space-canvas-process-2-CwGNu2T0.png',
            alt: 'TouchDesigner brush node network showing feedback and texture switching',
            natural: true,
          },
        ],
      },
      {
        heading: 'Learnings',
        paragraphs: [
          'This project helped me understand how gesture data can be shaped into reliable, expressive controls rather than simple triggers. I learned how to translate noisy, continuous hand-tracking signals into intentional states like drawing, switching modes and clearing space using CHOP-based logic and feedback systems.',
          'More importantly, I learned how visual feedback and constraints are critical in making gesture-driven interactions feel understandable and usable.',
        ],
      },
      {
        heading: 'Next steps',
        paragraphs: [
          'I want to explore how this gesture-based system could translate to drawing and composing on large-scale digital walls and architectural surfaces. Instead of interacting with a personal screen, gestures could be used to sketch, annotate or layer visuals directly onto walls, turning physical spaces into living canvases.',
          'This direction opens up possibilities for interactive installations, classrooms, studios and public spaces, where ideas are shaped at full scale through movement, collaboration and presence rather than mouse and keyboard input.',
        ],
      },
    ],
    tech: ['TouchDesigner', 'MediaPipe hand tracking', 'CHOPs', 'Feedback COMP', 'Circle & Switch TOPs'],
  },
};
