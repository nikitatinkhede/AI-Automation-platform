export const APP_ROUTES = {
  home: '/overview',
  overview: '/overview',
  login: '/login',
  signup: '/signup',
  requirements: '/requirement',
  mockups: '/mockups',
  testCases: '/testcases',
  testData: '/testdata',
};

export const SIDEBAR_ROUTES = [
  {
    key: 'overview',
    label: 'Overview',
    href: APP_ROUTES.overview,
    description: 'Workspace home',
  },
  {
    key: 'requirements',
    label: 'FRD & BRD Generation',
    href: APP_ROUTES.requirements,
    description: 'frd and brd',
  },
  {
    key: 'mockups',
    label: 'Wireframes & Mockups Generation',
    href: APP_ROUTES.mockups,
    description: 'wireframes and mockups',
  },
  {
    key: 'testcases',
    label: 'Test Cases Generation',
    href: APP_ROUTES.testCases,
    description: 'test cases',
  },
  {
    key: 'testdata',
    label: 'Test Data Generation',
    href: APP_ROUTES.testData,
    description: 'test data',
  },
];
