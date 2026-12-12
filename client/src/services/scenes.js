const home = { image: 'campus-night', focus: '64% 52%' }

const sectionScenes = {
  clubs: { image: 'hardware', focus: '69% 51%', title: 'Robotics lab' },
  events: { image: 'tournament', focus: '61% 40%', title: 'Sports court' },
  teasers: { image: 'editing-suite', focus: '68% 56%', title: 'Editing suite' },
  journal: { image: 'photo-walk', focus: '66% 40%', title: 'Photo walk' },
  dashboard: {
    image: 'campus-night',
    focus: '76% 60%',
    title: 'Student space',
  },
  login: { image: 'campus', focus: '70% 40%', title: 'Main entrance' },
  register: {
    image: 'campus-night',
    focus: '45% 62%',
    title: 'Campus at dusk',
  },
  contact: { image: 'campus', focus: '55% 60%', title: 'Main entrance' },
}
const themes = {
  tech: 'hardware',
  media: 'photo-walk',
  art: 'print-studio',
  green: 'garden',
  sport: 'tournament',
  innovation: 'idea-lab',
}
const eventImages = {
  'python-workshop': 'coding',
  'campus-photo-walk': 'photo-walk',
  'inter-school-tournament': 'tournament',
  'campus-planting-day': 'garden',
  'poster-print-lab': 'print-studio',
  'idea-jam': 'idea-lab',
  'prototype-open-lab': 'hardware',
}
export function sceneFor(route) {
  const section = route.path.split('/')[1]
  if (!section) return home
  const scene = sectionScenes[section] || sectionScenes.login
  if (route.name === 'teasers' && Object.hasOwn(eventImages, route.query.event))
    return { ...scene, image: eventImages[route.query.event] }
  if (route.name === 'club')
    return {
      ...scene,
      image: themes[String(route.params.slug).split('-')[0]] || scene.image,
    }
  if (route.name === 'event')
    return {
      ...scene,
      image: eventImages[route.params.slug] || scene.image,
      focus: '62% 52%',
    }
  if (route.name === 'finder') return { ...scene, image: 'idea-lab' }
  if (route.name === 'film')
    return {
      ...scene,
      image:
        route.params.slug === 'threshold' ? 'campus-night' : 'editing-suite',
    }
  if (route.name === 'story')
    return {
      ...scene,
      image:
        {
          'read-the-light': 'cover',
          'ink-on-paper': 'print-studio',
          'build-one-thing': 'hardware',
        }[route.params.slug] || 'photo-walk',
    }
  if (section === 'dashboard' && route.name !== 'dashboard')
    return {
      ...scene,
      image:
        {
          planner: 'editing-suite',
          profile: 'campus',
          notifications: 'photo-walk',
          'my-clubs': 'idea-lab',
          registrations: 'tournament',
          manage: 'hardware',
          'create-event': 'idea-lab',
          'edit-event': 'print-studio',
          participants: 'tech',
        }[route.name] || 'hardware',
    }
  return scene
}
