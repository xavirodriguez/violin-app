/** @remarks Configuration for dependency-cruiser */
module.exports = {
  forbidden: [
    {
      name: 'no-domain-depends-on-framework',
      comment:
        'The domain (lib) cannot depend on React, Next.js, Zustand, or other UI/framework packages.',
      severity: 'error',
      from: { path: '^lib', pathNot: '\\.test\\.tsx?$' },
      to: { path: '(react|next|zustand|opensheetmusicdisplay|@radix-ui)' },
    },
    {
      name: 'no-domain-depends-on-state-or-ui',
      comment: 'The domain (lib) cannot import from stores, hooks, components, or app layers.',
      severity: 'error',
      from: { path: '^lib', pathNot: '\\.test\\.tsx?$' },
      to: { path: '^(stores|hooks|components|app)' },
    },
    {
      name: 'no-stores-depend-on-ui',
      comment: 'State stores cannot import from hooks, components, or app layers.',
      severity: 'error',
      from: { path: '^stores', pathNot: '\\.test\\.tsx?$' },
      to: { path: '^(hooks|components|app)' },
    },
    {
      name: 'no-components-depend-on-app',
      comment: 'Components should not import from the app directory.',
      severity: 'error',
      from: { path: '^components' },
      to: { path: '^app' },
    },
    {
      name: 'no-hooks-depend-on-app-or-components',
      comment: 'Hooks must not import from app or component directories.',
      severity: 'error',
      from: { path: '^hooks' },
      to: { path: '(^app|^components)' },
    },
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    tsConfig: { fileName: 'tsconfig.json' },
    doNotFollow: { path: 'node_modules' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default'],
      mainFields: ['main', 'module', 'exports'],
    },
  },
}
