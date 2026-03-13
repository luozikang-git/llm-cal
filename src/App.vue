<template>
  <AppLayout v-model:active-page="activePage">
    <InferenceCalcPage v-show="activePage === 'calc'" />
    <SftCalcPage v-show="activePage === 'sft'" />
    <PretrainCalcPage v-show="activePage === 'pretrain'" />
  </AppLayout>
</template>

<script setup>
import { ref } from 'vue'
import AppLayout from './components/layout/AppLayout.vue'
import InferenceCalcPage from './components/pages/InferenceCalcPage.vue'
import SftCalcPage from './components/pages/SftCalcPage.vue'
import PretrainCalcPage from './components/pages/PretrainCalcPage.vue'

const activePage = ref('calc')
</script>
