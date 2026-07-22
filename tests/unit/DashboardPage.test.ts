import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import DashboardPage from '@/presentation/pages/dashboard/DashboardPage.vue';

describe('DashboardPage', () => {
  it('renderiza o título do jogo', () => {
    const wrapper = mount(DashboardPage);
    expect(wrapper.get('h1').text()).toBe('Olympics Sim');
  });
});
