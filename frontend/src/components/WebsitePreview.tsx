import { type CSSProperties } from 'react';
import type { Project } from '../data/projects';
import './Portfolio.css';

// Use the complete page strip inside a real viewport, with the phone above it.
// The outer link/button supplies the accessible name and the focus trigger.
export function WebsitePreview({ project }: { project: Project }) {
  return (
    <span className="studio-devices" aria-hidden="true">
      <span className="studio-browser">
        <span className="studio-toolbar"><i /><i /><i /></span>
        <span className="studio-monitor" data-scroll={project.scroll ? true : undefined}>
          <img src={project.scroll || project.thumbnail} loading="lazy" decoding="async" alt="" />
        </span>
      </span>
      {project.phone && (
        <span className="studio-phone">
          <img src={project.phone} loading="lazy" decoding="async" alt="" />
        </span>
      )}
    </span>
  );
}

export function websiteColour(project: Project): CSSProperties {
  const colour = ({ 'shri-krishna-high-school': '#335593', peblo: '#734ca2', yeahchutti: '#8d634a' } as Record<string, string>)[project.id];
  return { '--site-tint': colour ?? '#6f343d' } as CSSProperties;
}
