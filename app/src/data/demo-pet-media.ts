import type { PetActionKey } from '@/services/pet-avatar';

export const demoPetImages: Partial<Record<PetActionKey, number>> = {
  stand: require('@/assets/images/demo/stand.gif'),
  sit: require('@/assets/images/demo/sit.gif'),
  lie_down: require('@/assets/images/demo/lie_down.gif'),
  walk: require('@/assets/images/demo/walk.gif'),
  jump: require('@/assets/images/demo/jump.gif'),
};
