import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import DashboardPage from '@/presentation/pages/dashboard/DashboardPage.vue';

describe('DashboardPage', () => {
  it('renderiza o título do jogo', () => {
    const wrapper = mount(DashboardPage, {
      global: { plugins: [createPinia()] },
    });
    expect(wrapper.get('h1').text()).toBe('Olympics Sim');
  });
});
