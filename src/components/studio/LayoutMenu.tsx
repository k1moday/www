import { Check, ChevronDown, FolderOpen } from 'lucide-react';
import type { ViewMode } from '../../types/zine';
import { archiveOptions } from './archiveOptions';
import { listProjects, projectName } from '../../store/useZineStore';
import '../../styles/navigation.css';

interface LayoutMenuProps {
  mode: ViewMode;
  layout: string;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
}

export function LayoutMenu({ mode, layout, open, onToggle, onClose }: LayoutMenuProps) {
  const [, label, Icon] = archiveOptions[mode].find(([key]) => key === layout) ?? archiveOptions[mode][0];
  const projects = open ? listProjects() : [];
  return (
    <div className="dropdown-anchor layout-menu">
      <button type="button" className="layout-toggle" aria-label={'切换版式与项目，当前为' + label}
        aria-expanded={open} onClick={onToggle}>
        <Icon size={15} strokeWidth={1.7} />
        {label}
        <ChevronDown size={13} />
      </button>
      {open && (
        <nav className="dropdown-panel layout-options" aria-label="全部版式与本地项目">
          {(['albums', 'lives'] as const).map(group => (
            <section key={group}>
              <h3>{group === 'albums' ? '年度专辑' : '年度现场'}</h3>
              {archiveOptions[group].map(([key, name, Glyph, hint]) => {
                const active = mode === group && layout === key;
                return (
                  <a key={key} href={'#/' + group + '/' + key} aria-current={active ? 'page' : undefined}
                    onClick={onClose}>
                    <Glyph size={17} strokeWidth={1.6} />
                    <span>{name}<small>{hint}</small></span>
                    {active && <Check size={15} />}
                  </a>
                );
              })}
            </section>
          ))}
          {projects.length > 0 && (
            <section>
              <h3>本地项目</h3>
              {['', ...projects].map(id => (
                <a key={id} href={id ? '?project=' + encodeURIComponent(id) : './'}
                  aria-current={id === projectName ? 'true' : undefined}
                  onClick={event => {
                    if (id === projectName) event.preventDefault();
                    onClose();
                  }}>
                  <FolderOpen size={16} />
                  <span>{id || '主工作区'}</span>
                  {id === projectName && <Check size={15} />}
                </a>
              ))}
            </section>
          )}
        </nav>
      )}
    </div>
  );
}
