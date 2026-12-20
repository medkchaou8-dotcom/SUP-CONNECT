<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { Aperture, Cpu, Trophy, Lightbulb, Check } from '@lucide/vue'
import ClubCard from '../components/ClubCard.vue'
import DirectoryHeader from '../components/DirectoryHeader.vue'
import ResourceState from '../components/ResourceState.vue'
import { useResource } from '../services/useResource.js'
const { data, loading, error, refresh } = useResource('/clubs')
const questions = [
  {
    title: 'What would you like to do?',
    choices: [
      { label: 'Build and experiment', icon: Cpu, tags: ['tech', 'ieee'] },
      {
        label: 'Organize and connect',
        icon: Aperture,
        tags: ['media', 'innovation'],
      },
      { label: 'Play basketball', icon: Trophy, tags: ['sport'] },
      { label: 'Explore cybersecurity', icon: Cpu, tags: ['green'] },
    ],
  },
  {
    title: 'Pick an activity.',
    choices: [
      { label: 'Plan an event', icon: Aperture, tags: ['media'] },
      { label: 'Build a robot', icon: Cpu, tags: ['tech'] },
      { label: 'Solve a CTF challenge', icon: Cpu, tags: ['green'] },
      {
        label: 'Develop a social project',
        icon: Lightbulb,
        tags: ['innovation'],
      },
      { label: 'Train with a team', icon: Trophy, tags: ['sport'] },
      { label: 'Join a technical workshop', icon: Cpu, tags: ['ieee'] },
    ],
  },
]

const answers = ref([null, null]),
  step = ref(0)
const matches = computed(() => {
  if (step.value !== 2) return []
  const tags = answers.value.map((v, i) => questions[i].choices[v].tags)
  return (data.value?.clubs || [])
    .map((club) => ({
      club,
      score:
        (tags[0].includes(club.theme) ? 2 : 0) +
        (tags[1].includes(club.theme) ? 3 : 0),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((x) => x.club)
})
const questionHeading = ref(null)
watch(step, async () => {
  await nextTick()
  questionHeading.value?.focus({ preventScroll: true })
})
function startOver() {
  answers.value = [null, null]
  step.value = 0
}
</script>
<template>
  <DirectoryHeader
    kicker="A two-question guide"
    title="Find your"
    accent="club."
    description="Choose an activity and a tool. We’ll match them to the clubs in the directory."
  />
  <div class="shell finder-page">
    <div v-if="step < 2" class="quiz-panel">
      <p class="eyebrow">Question {{ step + 1 }} of 2</p>
      <h2 ref="questionHeading" tabindex="-1">{{ questions[step].title }}</h2>
      <div class="quiz-options">
        <button
          v-for="(choice, index) in questions[step].choices"
          :key="choice.label"
          :aria-pressed="answers[step] === index"
          @click="answers[step] = index"
        >
          <component :is="choice.icon" :size="22" />{{ choice.label
          }}<Check v-if="answers[step] === index" :size="17" />
        </button>
      </div>
      <div class="actions">
        <button v-if="step" class="button button-outline" @click="step--">
          Back</button
        ><button
          class="button button-primary"
          :disabled="answers[step] === null"
          @click="step++"
        >
          {{ step === 0 ? 'Continue' : 'Show my matches' }}
        </button>
      </div>
    </div>
    <div v-else>
      <div class="section-heading">
        <div>
          <p class="eyebrow">Your club finder results</p>
          <h2 ref="questionHeading" tabindex="-1">Your matches</h2>
        </div>
        <button class="ruled-link" @click="startOver">Start again</button>
      </div>
      <p class="finder-answer">
        {{ questions[0].choices[answers[0]].label }} ·
        {{ questions[1].choices[answers[1]].label }}
      </p>
      <ResourceState :loading="loading" :error="error" @retry="refresh"
        ><div class="club-grid finder-results">
          <ClubCard v-for="club in matches" :key="club.id" :club="club" /></div
      ></ResourceState>
    </div>
  </div>
</template>
