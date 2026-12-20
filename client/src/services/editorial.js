export const coverPhoto = {
  id: 'photo-walk',
  title: 'Campus Photo Walk',
  alt: 'The SUP’COM campus building and road in daylight',
  width: 1200,
  height: 900,
  smallWidth: 480,
}

export const stories = [
  {
    slug: 'supcom-forum',
    title: 'SUP’COM Forum and Open Day',
    label: 'Campus life',
    theme: 'media',
    club: 'media-club',
    clubName: 'Team SUP’COM',
    deck: 'Students, engineers and industry meet to discuss ICT.',
    lead: 'The annual Forum and Open Day bring the SUP’COM community together for conferences and panel discussions.',
    cover: {
      ...coverPhoto,
      id: 'forum-event',
      title: 'SUP’COM Forum',
      alt: 'SUP’COM Forum event',
    },
    gallery: ['forum-event', 'media'],
    chapters: [
      [
        'Working together',
        'Preparing the event helps students practice teamwork, independence and responsibility.',
      ],
      [
        'Meet the community',
        'Talks and open discussions connect future engineers with current ideas in ICT.',
      ],
    ],
  },
  {
    slug: 'sup-robots',
    title: 'SUP’Robots',
    label: 'Robotics',
    theme: 'tech',
    club: 'tech-club',
    clubName: 'SUP’Robot',
    deck: 'Engineering challenges, creative teams and practical learning.',
    lead: 'More than 260 competitors and 200 visitors are expected for SUP’COM’s first robotics competition.',
    gallery: ['robot-event', 'ieee-event'],
    chapters: [
      [
        'The challenges',
        'Teams compete in line-following, all-terrain, fighter and rocket league challenges.',
      ],
      [
        'Build and test',
        'Electronics, programming and mechanics come together throughout the day.',
      ],
    ],
  },
  {
    slug: 'ctf-war',
    title: 'CTF War',
    label: 'Cybersecurity',
    theme: 'cybersecurity',
    club: 'sc2-club',
    clubName: 'SC²',
    deck: 'Learn security by solving challenges with a team.',
    lead: 'SC² invites students to test their cybersecurity skills in CTF War.',
    gallery: ['ctf-event'],
    chapters: [
      [
        'Solve together',
        'Work through practical security puzzles and share what you learn.',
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
]

export const filmPath = (film, type) => '/media/films/' + film.slug + '.' + type
export const duration = (seconds) =>
  Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
