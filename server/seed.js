import { randomBytes, scryptSync } from 'node:crypto'

const clubs = [
  [
    'tech-club',
    'SUP’Robot',
    'Robotics',
    'Build robots and compete together.',
    'SUP’Robot brings students together to design, program and test robots for practical challenges.',
    [
      'Learn robotics through practice',
      'Build and test robots in teams',
      'Compete in engineering challenges',
    ],
    'tech',
  ],
  [
    'media-club',
    'Team SUP’COM',
    'Community',
    'Connect students with the world of ICT.',
    'Team SUP’COM organizes the annual SUP’COM Forum and Open Day, bringing students, engineers and industry guests together.',
    [
      'Organize the annual Forum',
      'Welcome visitors at Open Day',
      'Develop teamwork and leadership',
    ],
    'media',
  ],
  [
    'sport-club',
    'SUP’Basket',
    'Basketball',
    'Play, train and represent SUP’COM.',
    'SUP’Basket brings students together on the court for training and competitions.',
    [
      'Train together',
      'Welcome players of all levels',
      'Represent SUP’COM in competitions',
    ],
    'sport',
  ],
  [
    'sc2-club',
    'SC²',
    'Cybersecurity',
    'Learn security through hands-on challenges.',
    'SUP’COM Cybersecurity Club explores digital security through workshops and capture-the-flag competitions.',
    [
      'Practice cybersecurity skills',
      'Compete in CTF challenges',
      'Share security knowledge',
    ],
    'cybersecurity',
  ],
  [
    'innovation-club',
    'Enactus SUP’COM',
    'Entrepreneurship',
    'Turn ideas into social impact.',
    'Enactus SUP’COM develops entrepreneurial projects with a positive social impact.',
    [
      'Build sustainable projects',
      'Practice entrepreneurship',
      'Create community impact',
    ],
    'innovation',
  ],
  [
    'ieee-supcom',
    'IEEE SUP’COM',
    'Student Association',
    'Connect, learn and grow with IEEE SUP’COM.',
    'IEEE SUP’COM connects students through technical activities and professional development workshops.',
    [
      'Share technical knowledge',
      'Develop communication skills',
      'Connect students and professionals',
    ],
    'ieee',
  ],
]

const events = [
  [
    'python-workshop',
    1,
    'SUP’Robots',
    'Competition',
    7,
    9,
    8,
    'SUP’COM',
    460,
    'SUP’COM hosts the first SUP’Robots competition, bringing students and young robotics enthusiasts together for line-following, all-terrain, fighter and rocket league challenges. Teams will design, test and present their robots, showcasing electronics, programming and mechanics. More than 260 competitors and 200 visitors are expected for a day of technology, creativity, teamwork and practical learning.',
  ],
  [
    'supcom-forum',
    2,
    'SUP’COM Forum and Open Day',
    'Forum',
    12,
    9,
    8,
    'SUP’COM',
    300,
    'Each year, SUP’COM organizes its Forum and Open Day with two days of conferences and panel discussions on current ICT topics. Preparing the events helps students develop teamwork, independence, responsibility and collaboration, essential qualities for future engineers.',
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
    'Cheer on SUP’Basket and other student teams at the inter-school basketball tournament.',
  ],
  [
    'ctf-war',
    4,
    'CTF War',
    'Competition',
    13,
    10,
    6,
    'SUP’COM',
    100,
    'Join SC² for CTF War, a cybersecurity challenge where teams solve practical security puzzles.',
  ],
  [
    'idea-jam',
    6,
    'Idea Jam',
    'Meetup',
    22,
    17,
    2,
    'SUP’COM',
    36,
    'Join Enactus SUP’COM to develop and pitch an idea with social impact.',
  ],
  [
    'campus-photo-walk',
    2,
    'Campus Photo Walk',
    'Meetup',
    6,
    16,
    2,
    'SUP’COM',
    40,
    'Explore SUP’COM through photography and share the moments that make campus life memorable.',
  ],
  [
    'prototype-open-lab',
    7,
    'Public Speaking Workshop',
    'Workshop',
    3,
    18,
    2,
    'SUP’COM',
    80,
    'What makes a speaker worth listening to? The IEEE SUP’COM GRSS–AESS Joint Chapter presents an interactive public speaking workshop with Mohamed Jeljli, a SUP’COM student. Learn the foundations of effective oral communication through voice, body language and audience engagement. Practical tips, exercises and role-play will help you speak with confidence and captivate an audience. Thursday, 10 December 2026 at 6:00 PM.',
  ],
]

export const clubCategories = [...new Set(clubs.map((club) => club[2]))]
export const eventTypes = [...new Set(events.map((event) => event[3]))]

export function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`
}

export function seed(db, includeDemo) {
  const insertClub = db.prepare(`
    INSERT INTO clubs (id, slug, name, category, tagline, description, objectives, email, theme)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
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
      {
        'tech-club': 1,
        'media-club': 2,
        'sport-club': 3,
        'sc2-club': 4,
        'innovation-club': 6,
        'ieee-supcom': 7,
      }[slug],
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
    if (slug === 'prototype-open-lab')
      start.setTime(Date.parse('2026-12-10T17:00:00Z'))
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
      'Karim Mnasri',
      'student@supconnect.test',
      hashPassword('CampusDemo2026!'),
      'Engineering',
    )
    const manager = user.run(
      'Mohamed Kchaou',
      'manager@supconnect.test',
      hashPassword('CampusDemo2026!'),
      'Engineering',
    )
    db.prepare(
      'UPDATE users SET email_verified_at=?,portrait=? WHERE id=?',
    ).run(new Date().toISOString(), 'student', student.lastInsertRowid)
    db.prepare(
      'UPDATE users SET email_verified_at=?,portrait=? WHERE id=?',
    ).run(new Date().toISOString(), 'sc2-chair', manager.lastInsertRowid)
    db.prepare(
      'INSERT INTO memberships (user_id, club_id) VALUES (?, 1), (?, 4)',
    ).run(student.lastInsertRowid, manager.lastInsertRowid)
    db.prepare(
      'INSERT INTO club_managers (user_id, club_id) VALUES (?, 4)',
    ).run(manager.lastInsertRowid)
    db.prepare(
      'INSERT INTO registrations (user_id, event_id) VALUES (?, 1)',
    ).run(student.lastInsertRowid)
  }
}

// Apply the revised sample catalog once to existing local databases.
export function migrateCatalog(db) {
  if (db.prepare('PRAGMA user_version').get().user_version >= 8) return
  const updateClub = db.prepare(
    'UPDATE clubs SET name=?,category=?,tagline=?,description=?,objectives=?,theme=? WHERE slug=?',
  )
  for (const [
    slug,
    name,
    category,
    tagline,
    description,
    objectives,
    theme,
  ] of clubs) {
    updateClub.run(
      name,
      category,
      tagline,
      description,
      JSON.stringify(objectives),
      theme,
      slug,
    )
  }
  if (!db.prepare("SELECT 1 FROM events WHERE slug='supcom-forum'").get())
    db.prepare(
      "UPDATE events SET slug='supcom-forum' WHERE slug='campus-photo-walk'",
    ).run()
  const updateEvent = db.prepare(
    'UPDATE events SET title=?,type=?,location=?,capacity=?,description=?,cover_id=? WHERE slug=?',
  )
  const coverIds = [
    'robot-event',
    'forum-event',
    'tournament',
    'ctf-event',
    'idea-lab',
    'photo-walk',
    'ieee-event',
  ]
  for (let i = 0; i < events.length; i++) {
    const [slug, , title, type, , , , location, capacity, description] =
      events[i]
    updateEvent.run(
      title,
      type,
      location,
      capacity,
      description,
      coverIds[i],
      slug,
    )
  }
  db.prepare(
    "INSERT OR IGNORE INTO events(slug,club_id,title,type,starts_at,ends_at,location,capacity,description,cover_id) VALUES('campus-photo-walk',(SELECT id FROM clubs WHERE slug='media-club'),'Campus Photo Walk','Meetup','2026-12-24T15:00:00.000Z','2026-12-24T17:00:00.000Z','SUP’COM',40,'Explore SUP’COM through photography and share the moments that make campus life memorable.','photo-walk')",
  ).run()
  db.prepare(
    "UPDATE events SET starts_at='2026-12-10T17:00:00.000Z',ends_at='2026-12-10T19:00:00.000Z' WHERE slug='prototype-open-lab'",
  ).run()
  db.prepare("DELETE FROM events WHERE slug='poster-print-lab'").run()
  const art = db.prepare("SELECT id FROM clubs WHERE slug='art-club'").get()
  if (art) {
    db.prepare('DELETE FROM club_managers WHERE club_id=?').run(art.id)
    db.prepare('DELETE FROM memberships WHERE club_id=?').run(art.id)
    db.prepare('DELETE FROM club_officers WHERE club_id=?').run(art.id)
    db.prepare('DELETE FROM clubs WHERE id=?').run(art.id)
  }
  db.exec('PRAGMA user_version = 8')
}
