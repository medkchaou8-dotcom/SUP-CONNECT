<script setup>
import { ArrowUpRight, MapPin } from '@lucide/vue'
</script>

<template>
  <footer class="site-footer">
    <div class="shell footer-main">
      <div>
        <RouterLink to="/" class="footer-brand"
          >SUP’<strong>CONNECT</strong></RouterLink
        >
        <p>Student clubs and campus events at SUP’COM.</p>
      </div>
      <nav aria-label="Footer navigation">
        <span class="footer-label">Explore</span>
        <RouterLink to="/clubs">Student clubs</RouterLink>
        <RouterLink to="/events">Upcoming events</RouterLink>
      </nav>
      <div class="footer-contact">
        <span class="footer-label">Campus</span>
        <span
          ><MapPin :size="15" /> Higher School of Communication of Tunis</span
        >
        <RouterLink to="/contact"
          >Contact SUP’CONNECT <ArrowUpRight :size="14"
        /></RouterLink>
      </div>
    </div>
    <div class="shell footer-bottom">
      <span>© {{ new Date().getFullYear() }} SUP’CONNECT</span>
      <span>Groupe 12 · Web Project</span>
    </div>
  </footer>
</template>
