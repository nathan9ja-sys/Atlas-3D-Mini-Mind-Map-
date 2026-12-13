export const CLUSTERS = {
  self: {
    id: 'self',
    name: 'Center (Me)',
    shape: 'sphere',
    shapeLabel: 'Sphere',
    color: '#ffffff',
    highContrastColor: '#ffffff',
  },
  virtue: {
    id: 'virtue',
    name: 'Character & Virtue',
    shape: 'octahedron',
    shapeLabel: 'Diamond',
    color: '#f59e0b',
    highContrastColor: '#fcd34d',
  },
  relational: {
    id: 'relational',
    name: 'Relational Ethics',
    shape: 'sphere',
    shapeLabel: 'Sphere',
    color: '#38bdf8',
    highContrastColor: '#7dd3fc',
  },
  civic: {
    id: 'civic',
    name: 'Justice & Duty',
    shape: 'box',
    shapeLabel: 'Cube',
    color: '#34d399',
    highContrastColor: '#6ee7b7',
  },
  practice: {
    id: 'practice',
    name: 'Lived Practice',
    shape: 'tetrahedron',
    shapeLabel: 'Tetrahedron',
    color: '#f472b6',
    highContrastColor: '#f9a8d4',
  },
};

export const RELATIONSHIP_TYPES = {
  grounds: {
    id: 'grounds',
    label: 'Grounds',
    color: '#38bdf8',
    dash: false,
    description: 'Foundational principle that anchors another idea',
  },
  reinforces: {
    id: 'reinforces',
    label: 'Reinforces',
    color: '#34d399',
    dash: false,
    description: 'Two ideas that strengthen each other in practice',
  },
  tensions: {
    id: 'tensions',
    label: 'In Tension With',
    color: '#f59e0b',
    dash: true,
    description: 'Productive moral tension requiring balance',
  },
  expresses: {
    id: 'expresses',
    label: 'Expresses',
    color: '#f472b6',
    dash: true,
    description: 'How an inner value shows up as outward action',
  },
};

export const INITIAL_NODES = [
  {
    id: 'me-center',
    title: 'Me (Moral Center)',
    cluster: 'self',
    status: 'active',
    tags: ['center', 'identity', 'conscience'],
    description:
      'The individual at the center — holding, weighing, and living out competing and reinforcing moral ideas.',
    position: [0, 0, 0],
  },
  {
    id: 'empathy',
    title: 'Empathy',
    cluster: 'relational',
    status: 'active',
    tags: ['care', 'listening', 'perspective'],
    description:
      'Stepping into another person’s lived experience before judging or acting.',
    position: [-5.6, 3.2, 3.4],
  },
  {
    id: 'compassion',
    title: 'Compassion',
    cluster: 'relational',
    status: 'active',
    tags: ['kindness', 'relief', 'action'],
    description:
      'Empathy paired with a willingness to help reduce unnecessary suffering.',
    position: [-8.4, 5.4, -1.2],
  },
  {
    id: 'forgiveness',
    title: 'Forgiveness',
    cluster: 'relational',
    status: 'prototype',
    tags: ['grace', 'repair', 'release'],
    description:
      'Releasing resentment without erasing accountability, making room for repair.',
    position: [-6.0, 2.2, -4.4],
  },
  {
    id: 'honesty',
    title: 'Honesty',
    cluster: 'virtue',
    status: 'active',
    tags: ['truth', 'integrity', 'clarity'],
    description:
      'Speaking and living truthfully even when convenience favors a softer fiction.',
    position: [5.8, 3.4, 3.0],
  },
  {
    id: 'humility',
    title: 'Humility',
    cluster: 'virtue',
    status: 'active',
    tags: ['learning', 'restraint', 'openness'],
    description:
      'Recognizing the limits of one’s own perspective and staying open to correction.',
    position: [8.0, 6.2, -1.8],
  },
  {
    id: 'courage',
    title: 'Moral Courage',
    cluster: 'virtue',
    status: 'active',
    tags: ['conviction', 'risk', 'voice'],
    description:
      'Acting on principle when silence or conformity would be easier.',
    position: [5.2, 2.1, -4.2],
  },
  {
    id: 'fairness',
    title: 'Fairness',
    cluster: 'civic',
    status: 'active',
    tags: ['equity', 'impartiality', 'balance'],
    description:
      'Giving every person equal moral weight regardless of status or closeness.',
    position: [-2.8, 6.6, -4.8],
  },
  {
    id: 'justice',
    title: 'Justice',
    cluster: 'civic',
    status: 'active',
    tags: ['accountability', 'rights', 'repair'],
    description:
      'Correcting systemic or interpersonal wrongs so dignity is protected.',
    position: [2.8, 6.8, -5.0],
  },
  {
    id: 'autonomy',
    title: 'Autonomy',
    cluster: 'civic',
    status: 'prototype',
    tags: ['agency', 'consent', 'freedom'],
    description:
      'Respecting each person’s right to steer their own life and choices.',
    position: [0.0, 4.6, 5.8],
  },
  {
    id: 'stewardship',
    title: 'Stewardship',
    cluster: 'practice',
    status: 'active',
    tags: ['future', 'care', 'sustainability'],
    description:
      'Caring for communities, tools, and the natural world beyond one’s own lifespan.',
    position: [-4.6, 4.8, 5.2],
  },
  {
    id: 'responsibility',
    title: 'Personal Responsibility',
    cluster: 'practice',
    status: 'active',
    tags: ['ownership', 'follow-through', 'duty'],
    description:
      'Owning the downstream effects of one’s decisions, words, and omissions.',
    position: [4.6, 4.5, 5.2],
  },
];

export const INITIAL_EDGES = [
  // Center branching out like brainwaves
  { source: 'me-center', target: 'empathy', type: 'grounds' },
  { source: 'me-center', target: 'honesty', type: 'grounds' },
  { source: 'me-center', target: 'fairness', type: 'grounds' },
  { source: 'me-center', target: 'responsibility', type: 'expresses' },
  { source: 'me-center', target: 'autonomy', type: 'grounds' },

  // Cross-correlations showing what each link means
  { source: 'empathy', target: 'compassion', type: 'expresses' },
  { source: 'empathy', target: 'forgiveness', type: 'reinforces' },
  { source: 'compassion', target: 'justice', type: 'tensions' }, // mercy vs strict accountability
  { source: 'honesty', target: 'empathy', type: 'tensions' }, // blunt truth vs gentle care
  { source: 'honesty', target: 'courage', type: 'reinforces' },
  { source: 'honesty', target: 'humility', type: 'reinforces' },
  { source: 'fairness', target: 'justice', type: 'grounds' },
  { source: 'justice', target: 'forgiveness', type: 'tensions' },
  { source: 'autonomy', target: 'responsibility', type: 'reinforces' },
  { source: 'responsibility', target: 'stewardship', type: 'expresses' },
  { source: 'courage', target: 'justice', type: 'expresses' },
];
