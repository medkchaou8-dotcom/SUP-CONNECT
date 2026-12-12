export const coverPhoto = {
  id: 'cover',
  title: 'Behind the lens, with Media Club',
  alt: 'A student in a rust shirt raises a silver film camera in a sunlit courtyard',
  width: 1152,
  height: 768,
  smallWidth: 640,
}

export const stories = [
  {
    slug: 'read-the-light',
    title: 'Read the light.',
    label: 'Photography',
    theme: 'media',
    club: 'media-club',
    clubName: 'Media Club',
    deck: 'A pocket field guide to noticing more on your next photo walk.',
    lead: 'A camera gives you an excuse to slow down. Walk a familiar route and the same wall can be three different pictures before you reach the end of it.',
    cover: coverPhoto,
    gallery: ['photo-walk', 'editing-suite'],
    chapters: [
      [
        'Start in the shade',
        'Stand just inside a doorway and look out. Notice where the light stops on the pavement. Wait for someone to cross that line, then try the same frame a few paces back. A phone camera works just as well for this exercise.',
      ],
      [
        'Edit in pairs',
        'Pick two frames that tell different parts of the same story. A wide shot can set the place while a detail gives the eye somewhere to land. Take both to the next Media Club session and ask which one your partner would lead with.',
      ],
    ],
  },
  {
    slug: 'ink-on-paper',
    title: 'Ink on paper.',
    label: 'Open studio',
    theme: 'art',
    club: 'art-club',
    clubName: 'Art Club',
    deck: 'Two colours, one sheet, and a reason to leave room for an accident.',
    lead: 'A screen print begins long before the ink touches the paper. It begins with choosing which part of a drawing you can leave out.',
    gallery: ['print-studio', 'art'],
    chapters: [
      [
        'Keep the first shape simple',
        'Sketch something you can recognize in silhouette. Cut a stencil, tape down a test sheet and make a single pull. Study the edges before deciding what the second colour should do.',
      ],
      [
        'Let two colours make a third',
        'Print a second layer slightly off the first. Where the inks overlap, a new shape appears. Put the misregistered print beside the neat one before choosing which to keep. Bring a sketch to the next Art Club workshop to try it.',
      ],
    ],
  },
  {
    slug: 'build-one-thing',
    title: 'Build one thing.',
    label: 'At the bench',
    theme: 'tech',
    club: 'tech-club',
    clubName: 'Tech Club',
    deck: 'A small exercise for anyone sitting down at a prototype bench for the first time.',
    lead: 'A useful first prototype answers one question. A light that responds to a switch is enough to start a conversation about the next version.',
    gallery: ['hardware', 'coding'],
    chapters: [
      [
        'Choose one question',
        'Write down what you want to learn before opening your editor. Can someone tell when the circuit is on? Can they reach the control? Give the first version one clear job.',
      ],
      [
        'Hand it to someone else',
        'Watch a teammate try the prototype without explaining how it works. Note where they hesitate. Change that one detail and repeat. The Tech Club open lab makes a good place to compare what each small test teaches you.',
      ],
    ],
  },
]

export const films = [
  {
    slug: 'threshold',
    title: 'Threshold',
    type: 'Campus portrait',
    seconds: 16,
    alt: 'The SUP’COM entrance, with its arched facade and Tunisian flag',
    description:
      'From the flag above the roofline to the steps at the entrance. A moving study of the school photograph.',
    credit: 'SUP’COM campus photograph supplied by the project team.',
  },
  {
    slug: 'in-the-making',
    title: 'In the Making',
    type: 'Club life',
    seconds: 20,
    alt: 'A sequence of student club activities from the photo film In the Making',
    description:
      'A camera, a workbench, a print table. Follow the tools that pass between students in this short photo film.',
    credit: 'Created from illustrative student-club photographs.',
  },
]

export const filmPath = (film, type) => '/media/films/' + film.slug + '.' + type
export const duration = (seconds) =>
  Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
