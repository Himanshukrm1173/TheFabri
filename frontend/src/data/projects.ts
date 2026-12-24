import projects from '../../../backend/src/portfolio.json';

export const projectsData = projects;
export type Project = (typeof projectsData)[number];
