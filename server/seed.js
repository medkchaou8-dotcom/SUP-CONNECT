import { randomBytes, scryptSync } from 'node:crypto'

const clubs = [
  [
    'tech-club',
    'Tech Club',
    'Technology',
    'Build, code, and experiment together.',
    'A community for curious builders. We run hands-on coding sessions, prototype with hardware, and share what we learn along the way.',
    [
      'Build practical engineering skills',
      'Share knowledge through peer workshops',
      'Prototype ideas in small teams',
    ],
    'tech',
  ],
  [
    'media-club',
    'Media Club',
    'Media',
    'Tell the stories that make campus yours.',
    'We bring campus stories to life through photography, video, and design. Join a shoot, learn editing, or help document the next student event.',
    [
      'Learn visual storytelling',
      'Document student-led initiatives',
      'Develop a creative portfolio',
    ],
    'media',
  ],
  [
    'sport-club',
    'Sport Club',
    'Sports',
    'Train together and find your team.',
    'From friendly matches to inter-school tournaments, we make it easy to get active and meet people through sport.',
    [
      'Make sport accessible to all levels',
      'Organize regular training sessions',
      'Represent SUP’COM in student competitions',
    ],
    'sport',
  ],
  [
    'green-club',
    'Green Club',
    'Sustainability',
    'Grow a greener campus, one project at a time.',
    'We bring students together for practical environmental projects, from planting days to resource-saving challenges on campus.',
    [
      'Care for shared campus spaces',
      'Promote practical sustainability',
      'Build student-led environmental projects',
    ],
    'green',
  ],
  [
    'art-club',
    'Art Club',
    'Arts & Culture',
    'Make space for creativity on campus.',
    'Our open studio brings together makers, illustrators, and anyone who wants to try something new. Materials and a friendly welcome are always part of the session.',
    [
      'Make creative practice accessible',
      'Share techniques in open studios',
      'Show student work on campus',
    ],
    'art',
  ],
  [
    'innovation-club',
    'Innovation Club',
    'Entrepreneurship',
    'Turn early ideas into real projects.',
    'Explore entrepreneurship through idea jams, collaborative prototyping, and peer feedback. Bring a question, a sketch, or a project you want to move forward.',
    [
      'Explore real problems with peers',
      'Practice pitching and prototyping',
      'Connect student project teams',
    ],
    'innovation',
  ],
]

const events = [
  [
    'python-workshop',
    1,
    'Python Workshop',
    'Workshop',
    3,
    14,
    3,
    'Room B1',
    50,
    'A hands-on introduction to Python. Bring your laptop and write your first scripts with help from Tech Club mentors. We’ll cover variables, loops, and functions, then build a small project together.',
  ],
  [
    'campus-photo-walk',
    2,
    'Campus Photo Walk',
    'Meetup',
    6,
    16,
    2,
    'Main entrance',
    24,
    'Explore SUP’COM through your lens. We’ll practice framing, light, and composition on a guided walk. A phone camera is all you need.',
  ],
  [
    'inter-school-tournament',
    3,
    'Inter-School Tournament',
    'Competition',
    9,
    9,
    8,
    'Sports complex',
    80,
    'Cheer on student teams at the inter-school basketball tournament. Check in at the sports complex before the first match.',
  ],
  [
    'campus-planting-day',
    4,
    'Campus Planting Day',
    'Volunteer',
    13,
    10,
    2,
    'Campus garden',
    30,
    'Help prepare and plant a new corner of the campus garden. Bring comfortable shoes. Tools and gloves will be available.',
  ],
  [
    'poster-print-lab',
    5,
    'Poster Print Lab',
    'Workshop',
    16,
    15,
    2,
    'Creative studio',
    20,
    'Make a two-color poster from sketch to print. The Art Club will provide materials and guide beginners through the process.',
  ],
  [
    'idea-jam',
    6,
    'Idea Jam',
    'Meetup',
    22,
    17,
    2,
    'Innovation lab',
    36,
    'Bring an idea or join a team for a quick design sprint. Each team will sketch a solution and share a two-minute pitch.',
  ],
  [
    'prototype-open-lab',
    1,
    'Prototype Open Lab',
    'Meetup',
    28,
    15,
    2,
    'Electronics lab',
    30,
    'Bring a project to the lab for peer feedback and prototyping time. You can also join a group to explore a new idea.',
  ],
]

export const clubCategories = [...new Set(clubs.map((club) => club[2]))]
export const eventTypes = [...new Set(events.map((event) => event[3]))]

export function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`
}

export function seed(db, includeDemo) {
  const insertClub = db.prepare(`
    INSERT INTO clubs (slug, name, category, tagline, description, objectives, email, theme)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `)
  for (const [
    slug,
    name,
    category,
    tagline,
    description,
    objectives,
    theme,
  ] of clubs) {
    insertClub.run(
      slug,
      name,
      category,
      tagline,
      description,
      JSON.stringify(objectives),
      `${slug}@example.test`,
      theme,
    )
  }

  const insertEvent = db.prepare(`
    INSERT INTO events (slug, club_id, title, type, starts_at, ends_at, location, capacity, description)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  for (const [
    slug,
    clubId,
    title,
    type,
    days,
    hour,
    duration,
    location,
    capacity,
    description,
  ] of events) {
    const start = new Date()
    start.setUTCDate(start.getUTCDate() + days)
    start.setUTCHours(hour - 1, 0, 0, 0)
    const end = new Date(start.valueOf() + duration * 3600000)
    insertEvent.run(
      slug,
      clubId,
      title,
      type,
      start.toISOString(),
      end.toISOString(),
      location,
      capacity,
      description,
    )
  }

  if (includeDemo) {
    const user = db.prepare(
      'INSERT INTO users (name, email, password_hash, program) VALUES (?, ?, ?, ?)',
    )
    const student = user.run(
      'Alex Student',
      'student@supconnect.test',
      hashPassword('CampusDemo2026!'),
      'Engineering',
    )
    const manager = user.run(
      'Sara Ben Salem',
      'manager@supconnect.test',
      hashPassword('CampusDemo2026!'),
      'Engineering',
    )
    db.prepare(
      'UPDATE users SET email_verified_at=?,portrait=? WHERE id=?',
    ).run(new Date().toISOString(), 'student', student.lastInsertRowid)
    db.prepare(
      'UPDATE users SET email_verified_at=?,portrait=? WHERE id=?',
    ).run(new Date().toISOString(), 'tech-chair', manager.lastInsertRowid)
    db.prepare(
      'INSERT INTO memberships (user_id, club_id) VALUES (?, 1), (?, 1)',
    ).run(student.lastInsertRowid, manager.lastInsertRowid)
    db.prepare(
      'INSERT INTO club_managers (user_id, club_id) VALUES (?, 1)',
    ).run(manager.lastInsertRowid)
    db.prepare(
      'INSERT INTO registrations (user_id, event_id) VALUES (?, 1)',
    ).run(student.lastInsertRowid)
  }
}
