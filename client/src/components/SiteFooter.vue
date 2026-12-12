<script setup>
import Brand from './Brand.vue'
</script>
<template>
  <footer class="site-footer">
    <div class="shell">
      <div class="foot-main">
        <div>
          <RouterLink to="/" aria-label="SUP’CONNECT home"
            ><Brand large
          /></RouterLink>
          <p>Student life at the Higher School of Communication of Tunis.</p>
        </div>
        <nav aria-label="Footer navigation">
          <RouterLink to="/clubs">Club directory</RouterLink
          ><RouterLink to="/events">Campus calendar</RouterLink
          ><RouterLink to="/teasers">Event teasers</RouterLink
          ><RouterLink to="/journal">Journal</RouterLink
          ><RouterLink to="/contact">Contact</RouterLink>
        </nav>
      </div>
      <div class="foot-credit">
        <span>SUP’COM · Tunis</span
        ><span>Group 12 · Karim Mnasri &amp; Mohamed Kchaou</span>
      </div>
    </div>
  </footer>
</template>
